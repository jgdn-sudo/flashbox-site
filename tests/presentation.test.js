import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as model from '../assets/js/calculator.js';
import {setupCalculator} from '../assets/js/deck-calculator.js';

async function deckFixture(t, deck) {
  const base = new URL('../praesentation/'+deck+'/', import.meta.url);
  const html = await readFile(new URL('index.html',base),'utf8');
  const js = await readFile(new URL('deck.js',base),'utf8');
  const dom = new JSDOM(html, {url:'https://flashbox.test/', runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const w = dom.window;
  w.__model = model;
  w.__setup = setupCalculator;
  w.eval(js.replace(/^import \* as model from '[^']+';/m,'const model = window.__model;')
    .replace(/^import \{ setupCalculator \} from '[^']+';/m,'const setupCalculator = window.__setup;'));
  const $ = id=>w.document.getElementById(id);
  const key = (el,key)=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  const enter = value=>{
    $('gaester').value = value;
    $('gaester').dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  return {w,$,key,enter};
}

for (const deck of ['pt-k7q3','std-r8n2']) {
  test(deck+' keeps the minimum guarantee separate from post-review cancellation rights',async t=>{
    const {w,$,enter}=await deckFixture(t,deck);
    const doc=w.document;
    assert.deepEqual([...doc.querySelectorAll('.chips button')].map(b=>Number(b.dataset.g)),[1000,1500,2000,3000]);
    // The Pigen & Trompeten deck deliberately leaves the internet sentence out of slide 2 (9296c03).
    assert.equal(/Uden internet aftaler vi med jer, hvordan personalet starter og lukker boksen/.test(doc.querySelector('.benefits').textContent),deck==='std-r8n2');
    assert.doesNotMatch(doc.querySelector('.benefits').textContent,/Passer sig selv|på stikket|træk stikket|slukker automatisk/i);
    const guarantee=doc.querySelector('[aria-label="Indtjeningsgaranti"]').textContent;
    assert.match(guarantee,/tidligt stop tilpasses garantien/);
    assert.match($('method').textContent,/Stopper I tidligere.*forholdsmæssigt.*frem til og med den dag, I giver besked/);
    assert.match($('method').textContent,/højeste af jeres optjente andel og garantien/);
    enter('999');
    const minimum=/mindst 1\.000 gæstebesøg om ugen/;
    assert.match($('continuation').textContent,minimum);
    doc.querySelector('[data-g="1000"]').click();
    assert.doesNotMatch($('continuation').textContent,minimum);
    doc.querySelector('[data-d="-1"]').click();
    assert.equal($('naetterOut').textContent,'1');
    assert.match($('continuation').textContent,/52 ugers drift.*faktiske køb.*Derefter kan Flashbox stoppe med 14 dages varsel.*I kan stoppe når som helst/);
    assert.doesNotMatch(doc.body.textContent,/120 køb|under grænsen/);
    assert.doesNotMatch($('continuation').textContent,minimum);
    doc.querySelector('[data-d="1"]').click();
    assert.doesNotMatch($('continuation').textContent,/høje skøn/);
    assert.match($('continuation').textContent,/faktiske køb/);
    enter('');
    assert.equal($('continuation').textContent,'');
  });
  test(deck+' accepts whole guest counts consistently and clears invalid estimates', async t=>{
    const {$,enter}=await deckFixture(t,deck);
    enter('555');
    assert($('gaester').checkValidity());
    assert.match($('annual').textContent,/kr\./);
    for(const input of ['555.1','-0.1','100001','']){
      enter(input);
      assert.equal($('annual').textContent,'—');
      assert.equal($('firstYear').textContent,'');
      assert.equal($('prints').textContent,'—');
    }
  });

  test(deck+' keeps offscreen slides inert and leaves play, video and inputs in control of their keys',async t=>{
    const {w,$,key}=await deckFixture(t,deck);
    const slides=[...w.document.querySelectorAll('.slide')];
    const active=()=>slides.filter(s=>!s.hasAttribute('inert'));
    assert.deepEqual(active(),[slides[0]]);
    if(deck==='std-r8n2') key(w.document.body,'ArrowRight');
    assert.deepEqual(active(),[$('film').closest('.slide')]);
    for(const el of [$('play'),$('film')]){
      assert(key(el,' '));
      assert(key(el,'ArrowRight'));
    }
    assert(key($('next'),' '));
    assert.deepEqual(active(),[$('film').closest('.slide')]);
    key(w.document.body,' ');
    key(w.document.body,'ArrowRight');
    assert.deepEqual(active(),[$('gaester').closest('.slide')]);
    assert(key($('gaester'),'ArrowLeft'));
    assert.deepEqual(active(),[$('gaester').closest('.slide')]);
    assert($('film').closest('[inert]'));
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' parses the visible shortcut label identically to the button and rejects partial grouping',async t=>{
    const {w,$,enter}=await deckFixture(t,deck);
    const chip=w.document.querySelector('[data-g="1000"]');
    chip.click();
    const amounts=()=>['annual','monthly','firstYear','prints','perNight'].map(k=>$(k).textContent);
    const expected=amounts();
    enter(chip.textContent);
    assert.deepEqual(amounts(),expected);
    assert.equal(chip.getAttribute('aria-pressed'),'true');
    enter('1.00');
    assert.equal($('annual').textContent,'—');
    assert.equal(chip.getAttribute('aria-pressed'),'false');
    assert.match($('guestHint').textContent,/1000 eller 1\.000/);
    enter('1 000');
    assert.deepEqual(amounts(),expected);
    assert($('gaester').checkValidity());
  });
  test(deck+' follows a slide link while the same presentation is open',async t=>{
    const {w,$}=await deckFixture(t,deck);
    $('next').click();
    assert.match($('count').textContent,/^2 /);
    const changed=new Promise(resolve=>w.addEventListener('hashchange',resolve,{once:true}));
    w.location.hash='1';
    await changed;
    assert.match($('count').textContent,/^1 /);
    assert(!$('deck').firstElementChild.hasAttribute('inert'));
    assert($('prev').disabled);
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' retries a failed video preload and recovers from later playback errors',async t=>{
    const {w,$}=await deckFixture(t,deck);
    const film=$('film'),play=$('play');
    let loads=0,attempts=0;
    Object.defineProperty(film,'error',{value:{code:4}});
    film.load=()=>loads++;
    film.play=async()=>{if(++attempts===1)throw Error('offline')};
    play.click();
    await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(loads,1);
    assert(!play.disabled);
    play.click();
    assert.equal(loads,2);
    assert(film.controls);
    film.dispatchEvent(new w.Event('error'));
    assert(!play.disabled);
    assert(!play.classList.contains('hidden'));
    assert(!film.controls);
  });

  test(deck+' ignores cancelled and multi-touch swipes and hides unavailable fullscreen',async t=>{
    const {w,$}=await deckFixture(t,deck);
    assert($('fs').hidden);
    const swipe=(type,x,n=1)=>{
      const points=Array(n).fill({clientX:x,clientY:100});
      const event=Object.assign(new w.Event(type,{bubbles:true}),{touches:points,changedTouches:points});
      $('deck').dispatchEvent(event);
    };
    swipe('touchstart',300);swipe('touchcancel',150);swipe('touchend',100);
    assert.match($('count').textContent,/^1 /);
    swipe('touchstart',300,2);swipe('touchend',100);
    assert.match($('count').textContent,/^1 /);
    swipe('touchstart',300);swipe('touchend',100);
    assert.match($('count').textContent,/^2 /);
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' supports keyboard navigation after a click without stealing browser shortcuts',async t=>{
    const {w,$,key}=await deckFixture(t,deck);
    $('next').click();
    $('next').focus();
    assert.match($('count').textContent,/^2 /);
    for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey','repeat']){
      const event=new w.KeyboardEvent('keydown',{key:'ArrowRight',[modifier]:true,bubbles:true,cancelable:true});
      assert($('next').dispatchEvent(event));
      assert.match($('count').textContent,/^2 /);
    }
    assert.equal(key($('next'),'ArrowRight'),false);
    assert.match($('count').textContent,/^3 /);
    assert.equal(key($('prev'),'ArrowLeft'),false);
    assert.match($('count').textContent,/^2 /);
  });
}

for (const deck of ['pt-k7q3', 'std-r8n2']) {
  test(deck+' defaults to weeks, keeps weekly revenue on a nights change and clears on a unit change',async t=>{
    const {w,$,enter,key}=await deckFixture(t,deck);
    const doc=w.document;
    const night=doc.querySelector('[name=period][value=night]');
    const week=doc.querySelector('[name=period][value=week]');
    assert(week.checked);
    assert.equal($('guestLabel').textContent,'Gæster pr. uge');
    enter('2.400');
    const annual=$('annual').textContent;
    assert.match($('guestHint').textContent,/1\.200/);
    if(deck==='pt-k7q3'){
      assert.match(annual,/35\.000/);
      assert.match($('rateNote').textContent,/30 %/);
      assert.match($('initialIncome').textContent,/6\.739/);
    } else {
      assert.match($('rateNote').textContent,/20 %.*25 %/);
    }
    doc.querySelector('[data-d="1"]').click();
    assert.equal($('annual').textContent,annual);
    assert.match($('guestHint').textContent,/800/);
    assert(key(night,'ArrowRight'));
    night.click();
    assert.equal($('guestLabel').textContent,'Gæster pr. aften');
    assert.equal($('gaester').value,'');
    assert.equal($('annual').textContent,'—');
    assert.equal($('rateNote').textContent,'');
    assert.equal($('guestHint').textContent,'');
    doc.querySelector('[data-g="800"]').click();
    assert.equal($('annual').textContent,annual);
    assert.match($('guestHint').textContent,/2\.400/);
    doc.querySelector('[data-d="-1"]').click();
    assert.notEqual($('annual').textContent,annual);
    week.click();
    enter('1.923');
    if(deck==='pt-k7q3'){
      assert.match($('rateNote').textContent,/25 %/);
      assert.match($('annual').textContent,/23\.400/);
      enter('1924');
      assert.match($('rateNote').textContent,/30 %/);
      assert.match($('annual').textContent,/28\.100/);
      enter('1200');
      assert.match($('annual').textContent,/14\.600/);
      assert.match($('initialIncome').textContent,/3\.370/);
      assert.match($('rateNote').textContent,/25 %/);
    }
    enter('3,000');
    assert.equal($('annual').textContent,'—');
    assert.equal($('rateNote').textContent,'');
    assert.match($('guestHint').textContent,/helt antal/);
  });
}

for (const deck of ['pt-k7q3','std-r8n2']) {
  test(deck+' shows kroner first and keeps rates, first year and assumptions behind one disclosure',async t=>{
    const {w,$,enter}=await deckFixture(t,deck);
    const method=$('method');
    assert.equal(method.tagName,'DETAILS');
    assert.equal(method.open,false);
    assert.equal(method.querySelector('summary').textContent,'Sådan regner vi');
    for (const id of ['firstYear','prints','perNight','rateNote','continuation'])
      assert(method.contains($(id)),id);
    for(const input of ['1.200','2.400','3.000']){
      enter(input);
      const visible=w.document.querySelector('main').cloneNode(true);
      visible.querySelector('#method').remove();
      assert.doesNotMatch(visible.textContent,/\d\s*%|250 betalte|52 ugers|køb pr\. 100|grundandel|startandel|månedsgennemsnit|startbonus/);
      assert.match(visible.querySelector('#annual').textContent,/kr\./);
      assert.match(visible.querySelector('#monthly').textContent,/kr\. om måneden/);
      assert.match(visible.textContent,/Estimat ekskl\. moms/);
      assert.match(method.textContent,/250 betalte køb om måneden efter refusioner\. Vi gør det op pr\. kvartal/);
      assert.match(method.textContent,deck==='pt-k7q3'?/50 %[\s\S]*25 %[\s\S]*30 %/:/40 %[\s\S]*20 %[\s\S]*25 %/);
      assert.equal(method.open,false);
    }
    method.open=true;
    $('next').click();
    assert.equal(method.open,false);
  });
}
