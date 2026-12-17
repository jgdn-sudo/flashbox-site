// Optional local browser check. Every page request is served from disk or aborted.
const assert = require('node:assert/strict');
const path = require('node:path');
const {existsSync} = require('node:fs');
const { chromium, webkit } = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://flashbox.test';
const sizes = [[320,640], [381,680], [390,844], [480,300], [568,320], [640,360], [667,375], [768,1024], [844,390], [1180,820], [1024,768], [1280,720]];
const routes = ['/beregner/', '/beregner.html?aftale=partner', '/praesentation/std-r8n2/#4', '/praesentation/pt-k7q3/#3'];

async function checkPage(page, route) {
  await page.goto(origin + route);
  const field = page.locator('#gaester');
  await field.fill('1.000');
  const annual = page.locator(route.startsWith('/beregner') ? '#annualResult' : '#annual');
  const displayed = await annual.innerText();
  const method=page.locator('#method');
  assert.equal(await method.locator('summary').innerText(),'Sådan regner vi');
  assert(!await page.locator('#continuation').isVisible());
  assert(!await page.locator('#firstYear, #firstYearResult').isVisible());
  if (route.startsWith('/beregner')) {
    assert(!await page.locator('#annualPrintsResult').isVisible());
  }
  await method.locator('summary').click();
  assert(await page.locator('#continuation').isVisible());
  if (route.startsWith('/beregner')) assert(await page.locator('#annualPrintsResult').isVisible());
  await method.locator('summary').click();
  if (route.includes('/praesentation/')) {
    assert(await page.isChecked('input[value="week"]'));
    await page.click('input[value="night"]');
    assert.equal(await field.inputValue(), '');
    await field.fill('500');
    assert.equal(await annual.innerText(),displayed);
    await page.click('input[value="week"]');
    await field.fill('1.000');
  }
  assert.match(displayed, /\d{2}\.\d{3}/);
  await field.fill('1000');
  assert.equal(await annual.innerText(), displayed);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    if (route.includes('/praesentation/')) {
      await field.fill('2.400');
      const layouts = await page.evaluate(() => {
        const nav = document.querySelector('.ui').offsetHeight;
        const trial = document.querySelector('#trial'), method = document.querySelector('#method');
        const problems = [];
        const verify = phase => {
          for (const el of document.querySelectorAll('.slide p,.slide h1,.slide h2,.slide li,.slide summary,.slide .fine,.period,.guest-unit,.period span,.chips button')) {
            if (el.closest('[hidden], details:not([open]) > :not(summary)')) continue;
            const slide = el.closest('.slide');
            if (el.getBoundingClientRect().bottom + slide.scrollTop + nav > slide.scrollHeight + 1) {
              problems.push([phase, el.textContent.trim().slice(0, 60), 'behind navigation']);
            }
            if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) {
              problems.push([phase, el.textContent.trim().slice(0, 60), 'horizontal overflow']);
            }
          }
        };
        verify('base');
        if (!trial) { method.open = true; verify('terms'); method.open = false; }
        if (trial) {
          document.querySelector('#showTrial').click();
          verify('guarantee');
          method.open = true;
          verify('terms');
          method.open = false;
          document.querySelector('#prev').click();
          if (!trial.hidden) problems.push(['previous did not close the guarantee']);
        }
        return problems;
      });
      assert.deepEqual(layouts, [], [route, width, height, 'calculator layout'].join(' '));
    }
    for (const count of ['1.000', '100.000']) {
      await field.fill(count);
      const failures = await field.evaluate(input => {
        const label = input.labels[0];
        const area = input.closest('.slide') || document.documentElement;
        return [input, label, area]
          .filter(el => el.scrollWidth > el.clientWidth + 1)
          .map(el => [el.tagName, el.scrollWidth, el.clientWidth]);
      });
      assert.deepEqual(failures, [], [route, width, height, count].join(' '));
    }
  }
  console.log(route, displayed, sizes.length, 'viewports OK');
}

async function checkNavigation(page) {
  for (const [deck, last] of [['pt-k7q3', 4], ['std-r8n2', 6]]) {
    await page.goto(origin + '/praesentation/' + deck + '/#1');
    await page.click('#next');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.innerText('#count'), '3 / ' + last);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.innerText('#count'), '2 / ' + last);
  }
  await page.goto(origin + '/praesentation/pt-k7q3/#3');
  await page.evaluate(() => document.fonts.ready);
  await page.fill('#gaester', '1.200');
  assert.match(await page.innerText('#annual'), /14\.600/);
  const checkOffer = async () => {
    await page.waitForFunction(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      return ['#trial h3', '#initialIncome', '.guarantee b'].every(s => {
        const {top, bottom, height} = box(s);
        return height > 0 && top >= box('.bar').bottom && bottom <= box('.ui').top;
      });
    });
    assert.match(await page.innerText('#initialIncome'), /3\.370/);
    assert.match(await page.innerText('.guarantee b'), /3\.500/);
    assert(!await page.locator('#firstYear').isVisible());
    assert.match(await page.textContent('#firstYear'), /16\.400/);
  };
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    await page.click('#next');
    await checkOffer();
    await page.click('#prev');
  }
  await page.setViewportSize({width:320,height:640});
  await page.click('#method summary');
  await page.locator('.slide--calc').evaluate(s => { s.scrollTop = s.scrollHeight; });
  await page.click('#next');
  await checkOffer();
  await page.setViewportSize({width:640,height:320});
  await checkOffer();
  console.log('Keyboard, trial terms and rotated offer verified');
}

async function checkHistory(page) {
  for (const route of ['/beregner/?gaester=500', '/beregner.html?aftale=partner&gaester=500']) {
    await page.goto(origin + route);
    await page.fill('#gaester', '998');
    await page.selectOption('#naetter', '3');
    const snapshot = () => page.evaluate(() => ({
      guests: document.querySelector('#gaester').value,
      nights: document.querySelector('#naetter').value,
      deal: document.querySelector('#aftale').value,
      annual: document.querySelector('#annualResult').innerText,
      sms: document.querySelector('#smsLead').href
    }));
    const edited = await snapshot();
    await page.click('.top__link');
    await page.goBack();
    await page.waitForFunction(value => document.querySelector('#annualResult').innerText === value, edited.annual);
    assert.deepEqual(await snapshot(), edited);
    assert.equal(page.url(), origin + route);
    if (route.includes('partner')) await page.selectOption('#aftale', 'normal');
    await page.fill('#gaester', '1,000');
    const invalid = await snapshot();
    assert.equal(invalid.annual, '—');
    assert.match(decodeURIComponent(invalid.sms), /\[antal\] gæster/);
    await page.click('.top__link');
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('#gaester').value === '1,000');
    assert.deepEqual(await snapshot(), invalid);
  }
  console.log('Browser Back restored matching inputs, estimates and SMS drafts');
}

async function checkClubExamples(page) {
  await page.goto(origin + '/');
  const example = page.locator('#dashboard img');
  assert.equal(await example.count(), 1);
  await example.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('#dashboard img').complete);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('main img')].map(img => img.decode()));
  });
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    const result = await page.evaluate(() => {
      const shot = document.querySelector('#dashboard img');
      const screen = shot.parentElement;
      const prints = document.querySelector('.hero__prints').getBoundingClientRect();
      const play = document.querySelector('.video__play span').getBoundingClientRect();
      const video = document.querySelector('.video').getBoundingClientRect();
      const pillars = [...document.querySelectorAll('#fordele .pillar')].map(item=>item.getBoundingClientRect());
      const b = shot.getBoundingClientRect();
      return [
        shot.naturalWidth, shot.naturalHeight,
        b.width > 160 && b.x >= 0 && b.right <= innerWidth + 1,
        // The visible portion includes the amount but stops before the next paragraph.
        screen.clientHeight / b.width > .79 && screen.clientHeight / b.width < .84,
        prints.width > 100 && prints.left >= 0 && prints.right < play.left,
        innerWidth > 720 || (Math.abs(video.left + video.right - innerWidth) < 1 &&
          prints.left < video.left && prints.right > video.left && video.height <= innerHeight),
        document.documentElement.scrollWidth <= innerWidth,
        pillars.length === 3 && pillars.every((p,i) => i===0 || (innerWidth<=820
          ? p.top >= pillars[i-1].bottom : p.top === pillars[0].top && p.left >= pillars[i-1].right))
      ];
    });
    assert.deepEqual(result, [780,1702,true,true,true,true,true,true], 'front page at ' + width);
  }
  await page.locator('#faq details').evaluateAll(rows => rows.forEach(row => row.open=true));
  for (const width of [320, 390, 720, 1280]) {
    await page.setViewportSize({width, height:640});
    assert(await page.evaluate(() => [...document.querySelectorAll('#faq summary, #faq p')].every(
      el => el.getBoundingClientRect().right<=innerWidth && el.scrollWidth<=el.clientWidth+1)), 'FAQ at ' + width);
  }
  console.log('Photo strips, benefits, earnings preview and open FAQ fit at phone and desktop widths');
}

async function checkContact(page) {
  await page.setViewportSize({width:320, height:568});
  for (const route of ['/', '/om-os/']) {
    await page.goto(origin + route);
    await page.click('.top__nav a[href="#kontakt"]');
    await page.evaluate(() => document.fonts.ready);
    const failures = await page.locator('#kontakt .btn').evaluateAll(buttons => buttons.filter(button => {
      const range = document.createRange();
      range.selectNodeContents(button);
      const bounds = button.getBoundingClientRect();
      return bounds.bottom > innerHeight || bounds.top < 0 || range.getBoundingClientRect().width > bounds.width - 12;
    }).map(button => button.textContent));
    assert.deepEqual(failures, [], route + ' contact links');
  }
  const team = page.locator('.team__photo');
  await team.evaluate(img => img.decode());
  assert(await team.isVisible());
  console.log('Contact anchors and buttons fit at 320px, team photo loaded');
}

(async () => {
  const browser = await (process.env.FLASHBOX_BROWSER === "webkit" ? webkit.launch({executablePath: webkit.executablePath()}) : chromium.launch({
    executablePath: process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  }));
  try {
    const page = await browser.newPage({locale: 'da-DK', serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(5000);
    let rejectVideo = true;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'blob:') return route.continue();
      if (url.origin !== origin || (rejectVideo && url.pathname.endsWith('.mp4'))) return route.abort();
      const file = path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      return route.fulfill({path:file});
    });
    for (const route of routes) await checkPage(page, route);
    await checkNavigation(page);
    await checkHistory(page);
    await checkClubExamples(page);
    await checkContact(page);
    for (const route of ['/praesentation/std-r8n2/#2','/praesentation/pt-k7q3/#1']) {
      rejectVideo = true;
      await page.goto(origin + route);
      await page.waitForFunction(() => document.querySelector('#film').error !== null);
      await page.click('#play');
      await page.locator('#play.retry').waitFor();
      rejectVideo = false;
      await page.click('#play');
      await page.waitForFunction(() => document.querySelector('#film').currentTime > 0);
      await page.click('#next');
      assert(await page.locator('#film').evaluate(film => film.paused));
      console.log(route, 'failed preload, failed playback, retry and pause OK');
    }
    rejectVideo = true;
    await page.goto(origin + '/');
    const play = page.locator('.video__play');
    const caption = page.locator('.video__caption');
    const initial = await caption.innerText();
    await play.click();
    await page.getByText('Videoen kunne ikke afspilles.', {exact:false}).waitFor();
    assert.ok(await play.isVisible());
    rejectVideo = false;
    await play.click();
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    assert.equal(await caption.innerText(), initial);
    assert.ok(await play.isHidden());
    assert.ok(await page.locator('.hero__prints').isHidden());
    await page.setViewportSize({width:390,height:844});
    await page.goto(origin + '/');
    await page.evaluate(() => document.fonts.ready);
    const poster = await page.locator('.video').boundingBox();
    assert(poster.width >= 345 && poster.y + poster.height > 844);
    // Click the visible play icon without first scrolling the entire player into view.
    await page.click('.video__play span');
    await page.waitForFunction(() => {
      const film = document.querySelector('.video video');
      const r = film.getBoundingClientRect();
      return film.currentTime > 0 && r.top >= 0 && r.bottom <= innerHeight &&
        Math.abs(r.top + r.bottom - innerHeight) < 2;
    });
    const playing = await page.locator('.video video').boundingBox();
    assert(Math.abs(playing.x) < 1 && Math.abs(playing.width - 390) < 1);
    assert(Math.abs(playing.height - playing.width * 16/9) < 1);
    assert(await page.evaluate(() => document.querySelector('video').playsInline &&
      !document.fullscreenElement && document.documentElement.scrollWidth <= innerWidth));
    assert(await page.locator('.hero__prints').isHidden());
    assert.deepEqual(errors, []);
    console.log('Video retry and centred inline mobile playback OK, no page errors');
  } finally {
    await browser.close();
  }
})();
