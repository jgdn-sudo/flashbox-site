import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as model from '../assets/js/calculator.js';
import {setupCalculator} from '../assets/js/deck-calculator.js';
async function fixture(query=''){
 const html=await readFile(new URL('../beregner/index.html',import.meta.url),'utf8');
 const script=await readFile(new URL('../assets/js/calculator-page.js',import.meta.url),'utf8');
 const dom=new JSDOM(html,{url:'https://flashbox.test/beregner/'+query,runScripts:'outside-only'});
 dom.window.__model=model;
 dom.window.eval(script.replace(/^import \* as model from '\.\/calculator\.js\?v=[^']+';/m,'const model=window.__model;'));
 const byId=id=>dom.window.document.getElementById(id);
 const input=(id,value)=>{byId(id).value=value;byId(id).dispatchEvent(new dom.window.Event('input',{bubbles:true}));};
 return {dom,byId,input,close:()=>dom.window.close()};
}
test('public calculator shows earnings first and includes logo prints in its assumptions',async()=>{const f=await fixture('?gaester=600');try{
 // 8/12 (Jesper): the big number is an ordinary year. 11/12: rounded for scanning, no startbonus or guarantee on the public calculator.
 assert.equal(f.byId('annualResult').textContent,'8.200–15.200 kr.');
 assert.equal(f.byId('monthlyResult').textContent,'680–1.270 kr. om måneden');
 assert.equal(f.byId('purchasesNightResult').textContent,'13–23');
 assert.equal(f.byId('annualPrintsResult').textContent,'2.600–4.900');
 assert.equal(f.byId('internalDetails').hidden,true);
 assert.equal(f.byId('termsDescription').textContent,'');
 const visible=f.dom.window.document.querySelector('main').cloneNode(true);visible.querySelector('#internalDetails').remove();
 assert(!/startbonus|garanti|seks uger|\d+ %/i.test(visible.textContent));
 assert.match(f.byId('taxLabel').textContent,/Ekskl. moms og før skat/i);
 assert.equal(f.byId('calculationError').hidden,true);
 assert.equal(f.byId('method').open,false);assert.equal(f.byId('personer'),null);
}finally{f.close()}});
test('calculator needs no venue name and opening presets recalculate',async()=>{const f=await fixture();try{
 assert.equal(f.byId('venue'),null);
 assert.equal(f.byId('naetter').tagName,'SELECT');assert.equal(f.byId('naetter').value,'2');
 f.input('gaester','600');
 f.byId('naetter').value='3';f.byId('naetter').dispatchEvent(new f.dom.window.Event('change',{bubbles:true}));
 const expected=model.calculateRange(600,3);const fmt=n=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:0}).format(Math.round(n/100)*100);
 assert.equal(f.byId('annualResult').textContent,fmt(expected.low.annual)+'–'+fmt(expected.high.annual)+' kr.');
}finally{f.close()}});
test('invalid inputs hide old estimates; zero opening gives zero',async()=>{const f=await fixture();try{
 f.input('gaester','');assert.equal(f.byId('calculationResults').hidden,true);assert.equal(f.byId('calculationError').hidden,false);assert.equal(f.byId('annualResult').textContent,'—');
 f.input('gaester','600');f.input('naetter','0');assert.equal(f.byId('annualResult').textContent,'0 kr.');
 f.input('naetter','8');assert.equal(f.byId('calculationResults').hidden,true);
}finally{f.close()}});
test('existing links restore numerical assumptions',async()=>{const f=await fixture('?visning=praesentation&gaester=1000&naetter=3&personer=1');try{
 assert.equal(f.byId('gaester').value,'1000');assert.equal(f.byId('naetter').value,'3');
 assert.equal(f.byId('calculationResults').hidden,false);
}finally{f.close()}});
test('guest count starts empty; prints clear with the input',async()=>{const f=await fixture();try{
 assert.equal(f.byId('gaester').value,'');assert.equal(f.byId('calculationResults').hidden,true);
 assert.equal(f.byId('annualPrintsResult').textContent,'—');
 f.input('gaester','600');assert.equal(f.byId('annualPrintsResult').textContent,'2.600–4.900');
 f.input('gaester','');assert.equal(f.byId('annualPrintsResult').textContent,'—');
}finally{f.close()}});
test('normal deal is the default and hidden; ?aftale=partner shows the deal, rates and first year',async()=>{const f=await fixture('?gaester=600');try{
 assert.equal(f.byId('aftale').value,'normal');assert.equal(f.byId('aftaleField').hidden,true);
 assert.equal(f.dom.window.document.querySelector('meta[name="robots"]'),null);
}finally{f.close()}
 const g=await fixture('?gaester=600&aftale=partner');try{
 assert.equal(g.byId('aftaleField').hidden,false);assert.equal(g.byId('internalDetails').hidden,false);assert.equal(g.byId('aftale').value,'partner');
 assert.equal(g.dom.window.document.querySelector('meta[name="robots"]').content,'noindex,nofollow');
 assert.equal(g.byId('annualResult').textContent,'10.200–19.000 kr.');
 assert.equal(g.byId('monthlyResult').textContent,'850–1.580 kr. om måneden');
 assert.equal(g.byId('firstYearResult').textContent,'12.500–21.200 kr.');
 assert.match(g.byId('termsDescription').textContent,/25 % de følgende 46 uger.*3\.500 kr\./);
 g.byId('aftale').value='normal';g.byId('aftale').dispatchEvent(new g.dom.window.Event('change',{bubbles:true}));
 assert.match(g.byId('termsDescription').textContent,/20 % de følgende 46 uger.*2\.500 kr\./);
}finally{g.close()}
});
test('launch partner estimates apply the 30 percent rate only to the scenarios that qualify',async()=>{const f=await fixture('?gaester=1000&aftale=partner');try{
 assert.equal(f.byId('annualResult').textContent,'17.000–38.000 kr.');
 assert.equal(f.byId('firstYearResult').textContent,'19.000–40.900 kr.');
 assert.match(f.byId('termsDescription').textContent,/30 %.*250 betalte køb om måneden efter refusioner.*750 køb i et helt kvartal/);
}finally{f.close()}});
test('the sms link carries the entered guests and nights',async()=>{const f=await fixture('?gaester=600&naetter=3');try{
 const href=decodeURIComponent(f.byId('smsLead').getAttribute('href'));
 assert(href.startsWith('sms:+4540505488?&body='));assert(href.includes('ca. 600 gæster pr. aften og åbent 3 aftener om ugen'));assert.match(href,/Kan vi få et personligt bud på, hvad vi kan tjene/);
}finally{f.close();}});
test('the calculator shows purchases per night and calls the prints fotostrips',async()=>{const f=await fixture('?gaester=500&naetter=2');try{
 assert.equal(f.byId('purchasesNightResult').textContent,'11–20');
 assert(f.dom.window.document.body.textContent.includes('fotostrips med jeres logo om året'));
}finally{f.close();}});

test('standard calculator prices each end of the range separately without disclosing rates',async t=>{
 const f=await fixture('?gaester=1000&naetter=02');
 t.after(f.close);
 assert.equal(f.byId('naetter').value,'2');
 assert.equal(f.byId('annualResult').textContent,'13.600–31.600 kr.');
 assert.equal(f.byId('termsDescription').textContent,'');
 assert.match(f.byId('method').textContent,/gennemsnit.*hvert kvartal/);
 assert.match(decodeURIComponent(f.byId('smsLead').href),/åbent 2 aftener/);
});

test('zero opening clears the assumptions, including after switching back',async t=>{
 const f=await fixture('?gaester=1000&naetter=0&aftale=partner');
 t.after(f.close);
 assert.equal(f.byId('purchasesNightResult').textContent,'0');
 assert.equal(f.byId('annualPrintsResult').textContent,'0');
 assert.equal(f.byId('monthlyResult').textContent,'0 kr. om måneden');
 assert.equal(f.byId('annualResult').textContent,'0 kr.');
 assert.equal(f.byId('internalDetails').hidden,true);
 assert.doesNotMatch(f.byId('taxLabel').textContent,/åbent hele året/);
 f.input('naetter','1');
 assert.match(f.byId('continuation').textContent,/52 ugers drift/);
 assert.equal(f.byId('internalDetails').hidden,false);
 assert.equal(f.byId('purchasesNightResult').textContent,'21–39');
 assert.match(decodeURIComponent(f.byId('smsLead').href),/åbent 1 aften om/);
});

test('invalid nights from a link are never sent as zero in the SMS draft',async t=>{
 for(const value of ['8','-1','2.3','bad','']){
  const f=await fixture('?gaester=600&naetter='+value);
  t.after(f.close);
  assert.equal(f.byId('calculationResults').hidden,true);
  assert.match(f.byId('calculationError').textContent,/aftener/);
  assert.match(decodeURIComponent(f.byId('smsLead').href),/åbent \[antal\] aftener/);
  f.input('naetter','2');
  assert.match(decodeURIComponent(f.byId('smsLead').href),/åbent 2 aftener/);
 }
});

test('homepage leads with the club outcome and keeps a single earnings example',async t=>{
 const dom=new JSDOM(await readFile(new URL('../index.html',import.meta.url),'utf8'));
 t.after(()=>dom.window.close());
 const doc=dom.window.document;
 const copy=selector=>doc.querySelector(selector).textContent.replace(/\s+/g,' ');
 const landing=copy('main');
 assert.doesNotMatch(landing,/Intet arbejde for personalet|\d\s*%|startbonus|lanceringspartner|ekstra (?:stor )?andel/i);
 assert.doesNotMatch(landing,/wi-?fi|internet|smartstik|driftsalarmer|papirbeholdning|målinger|500 gæster/i);
 const hero=copy('.hero');
 assert.equal(copy('.hero h1'),'Tjen ekstra på jeres klubaftener');
 assert.equal(copy('.hero__lead'),'I får en ekstra indtægt, der ikke kommer fra baren. Vi passer boksen.');
 assert.doesNotMatch(hero,/gratis reklame|fotograf/i);
 assert.ok(doc.querySelector('.hero + #fordele + #aftalen'));
 assert.deepEqual([...doc.querySelectorAll('#fordele h2')].map(h=>h.textContent),
   ['Ekstra indtægt','Gratis reklame','Vi passer boksen']);
 assert.match(copy('#fordele'),/Gæsterne betaler for billederne.*andel af hvert køb/i);
 assert.equal(copy('#fordele .pillar:nth-child(2) p'),'Jeres logo på gæsternes køleskabe.');
 assert.equal(copy('#fordele .pillar:nth-child(3) p'),'Vi står for vedligeholdelse, papirskift og al support.');
 assert.doesNotMatch(hero,/Gæsterne køber to fotostrips/i);
 assert.match(copy('.hero__terms'),/0 kr\. for klubben.*ingen binding/i);
 assert.ok(doc.querySelector('.hero__terms + a[href="/beregner/"]'));
 assert.ok(doc.querySelector('.hero img[alt*="logo"]'));
 assert.equal(landing.match(/2\.500 kr\./g)?.length,1);
 const guarantee=copy('#aftalen');
 assert.match(guarantee,/2\.500 kr\..*seks uger/i);
 assert.match(guarantee,/betaler vi forskellen/i);
 assert.doesNotMatch(guarantee,/ekskl\. moms|stopper I|ved tidligt stop/i);
 assert.ok([...doc.querySelectorAll('#faq details:not([open])')].some(item=>
   /garantien pr\. dag til og med den dag, I giver besked/i.test(item.textContent)));
 assert.match(copy('#dashboard'),/fiktive tal/i);
 assert.equal(doc.querySelectorAll('#dashboard img').length,1);
 const example=doc.querySelector('#dashboard img');
 assert.match(example.src,/indtjening\.webp/);
 assert.match(example.alt,/andel.*ekskl\. moms/i);
 assert.match(copy('#faq'),/0,83 m²/);
 assert.doesNotMatch(copy('#faq'),/\d+\s*cm\b/);
 assert.match(copy('#kontakt'),/Få et bud på jeres indtjening.*Skriv klubbens navn, by og hvor mange gæster I har på en typisk uge/i);
 assert.match(decodeURIComponent(doc.querySelector('#kontakt a[href^="sms:"]').href),/gæstebesøg om ugen.*Hvad kan vi tjene med en fotoboks/i);
});

test('annual estimates include the 52-week assumption and keep termination terms in meeting mode',async t=>{
 for(const query of ['?gaester=500&naetter=1','?gaester=500&naetter=1&aftale=partner']){
  const f=await fixture(query);
  t.after(f.close);
  const note=()=>f.byId('continuation').textContent;
  assert.match(note(),/52 ugers drift/);
  if(query.includes('partner'))assert.match(note(),/faktiske køb.*Derefter kan Flashbox stoppe med 14 dages varsel.*I kan stoppe når som helst/);
  else assert.doesNotMatch(note(),/prøveperioden|varsel|stoppe/);
  assert.doesNotMatch(note(),/høje skøn|120 køb/);
  const minimum=/mindst 1\.000 gæstebesøg om ugen/;
  assert.match(note(),minimum);
  assert.equal(f.byId('annualResult').textContent,query.includes('partner')?'4.300–7.900 kr.':'3.400–6.300 kr.');
  f.input('naetter','2');
  assert.doesNotMatch(note(),minimum); // 500 × 2 reaches the weekly threshold.
  f.input('naetter','3');
  f.input('gaester','333');
  assert.match(note(),minimum);
  f.input('gaester','334');
  assert.doesNotMatch(note(),minimum);
  assert.doesNotMatch(note(),/høje skøn|120 køb|mindst 500/);
  f.input('naetter','0');
  assert.equal(note(),'');
  f.input('naetter','1');
  assert.match(note(),/52 ugers drift/);
  assert.equal(note().includes('faktiske køb'),query.includes('partner'));
  f.input('gaester','');
  assert.equal(note(),'');
 }
});

test('Danish grouped guest counts work in links, typing, presets and SMS drafts',async t=>{
  const f=await fixture('?gaester=1.000&naetter=02');
  t.after(f.close);
  const link=()=>decodeURIComponent(f.byId('smsLead').href);
  for(const guests of [null,'1000','1.000','1 000','1\u00a0000','1\u202f000']){
    if(guests!==null)f.input('gaester',guests);
    assert.equal(f.byId('annualResult').textContent,'13.600–31.600 kr.');
    assert.equal(f.byId('purchasesNightResult').textContent,'21–39');
    assert.doesNotMatch(f.byId('continuation').textContent,/mindst 1\.000/);
    assert.match(link(),/ca\. 1\.000 gæster pr. aften og åbent 2 aftener/);
  }
  f.input('naetter','3');
  assert.match(link(),/ca\. 1\.000 gæster pr. aften og åbent 3 aftener/);
});

test('bad grouping and decimals clear prices and SMS counts until corrected',async t=>{
  const f=await fixture('?gaester=600.0');
  t.after(f.close);
  assert.equal(f.byId('gaester').value,'600');
  for(const guests of ['1.00','1,000','555.1','1e3','1.000.000','100.001','0.500','100001']){
    f.input('gaester',guests);
    assert(!f.byId('gaester').checkValidity(),guests);
    assert(f.byId('calculationResults').hidden,guests);
    assert.match(f.byId('calculationError').textContent,/1000 eller 1\.000/);
    assert.equal(f.byId('annualResult').textContent,'—');
    assert.match(decodeURIComponent(f.byId('smsLead').href),/ca\. \[antal\] gæster/);
  }
  f.input('gaester','100.000');
  assert(f.byId('gaester').checkValidity());
  assert.equal(f.byId('calculationResults').hidden,false);
  assert.equal(model.parseGuests('100.000'),100000);
  assert.equal(model.parseGuests('12.345'),12345);
  assert.equal(model.parseGuests('0'),0);
});

test('homepage video restores the play button on rejection or media error, then reloads on retry',async t=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const dom=new JSDOM(html,{runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const w=dom.window,d=w.document;
  const film=d.querySelector('.video video'),button=d.querySelector('.video__play');
  const caption=d.querySelector('.video__caption'),initial=caption.textContent;
  let loads=0,attempts=0;
  film.load=()=>{loads++};
  film.play=async()=>{if(++attempts===1)throw Error('offline')};
  w.eval([...d.scripts].find(s=>s.textContent.includes('video__play')).textContent);
  button.click();
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(button.disabled,false);
  assert.equal(film.controls,false);
  assert(!button.closest('.is-playing'));
  assert.match(caption.textContent,/prøve igen/);
  button.click();
  assert.equal(film.controls,true);
  assert.equal(caption.textContent,initial);
  Object.defineProperty(film,'error',{value:{code:2}});
  film.dispatchEvent(new w.Event('error'));
  assert(!button.disabled);
  assert.match(button.getAttribute('aria-label'),/igen/);
  button.click();
  assert.equal(loads,1);
  assert.equal(attempts,3);
  assert.equal(film.controls,true);
  assert.equal(caption.textContent,initial);
});

test('browser history restores price and SMS from restored fields, including invalid values',async t=>{
  const f=await fixture('?gaester=500&naetter=2');
  t.after(f.close);
  const w=f.dom.window;
  const show=()=>w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));
  show();
  f.byId('gaester').value='998';
  f.byId('naetter').value='3';
  await new Promise(resolve=>w.setTimeout(resolve,0));
  assert.equal(f.byId('annualResult').textContent,'25.500–47.400 kr.');
  assert.match(decodeURIComponent(f.byId('smsLead').href),/998 gæster.*3 aftener/);
  show();
  f.byId('gaester').value='998,5';
  await new Promise(resolve=>w.setTimeout(resolve,0));
  assert.equal(f.byId('annualResult').textContent,'—');
  assert.match(decodeURIComponent(f.byId('smsLead').href),/\[antal\] gæster/);
});

test('shared links never join different lines into one guest count',async t=>{
  for(const newline of ['%0A','%0D','%0D%0A']){
    const f=await fixture('?gaester=600'+newline+'5');
    t.after(f.close);
    assert.equal(f.byId('annualResult').textContent,'—');
    assert.match(decodeURIComponent(f.byId('smsLead').href),/\[antal\] gæster/);
  }
});

test('calculator explains refunds and the FAQ covers payment, photo deletion and access',async t=>{
  const dom=new JSDOM(await readFile(new URL('../index.html',import.meta.url),'utf8'));
  t.after(()=>dom.window.close());
  const faq=dom.window.document.getElementById('faq').textContent;
  const f=await fixture('?gaester=600');
  t.after(f.close);
  assert.match(f.byId('method').textContent,/betalte køb efter refusioner/);
  assert.match(faq,/Alle beløb er ekskl\. moms/);
  assert.match(faq,/Billederne slettes normalt efter 60–75 minutter.*ingen adgang.*ikke online/);
});

test('local pages, links, media, scripts, fragments and contact details resolve consistently',async t=>{
  const origin='https://flashbox.dk';
  const pages=['/','/om-os/','/beregner/','/beregner.html','/404.html','/praesentation/pt-k7q3/','/praesentation/std-r8n2/'];
  const file=path=>new URL('..'+path+(path.endsWith('/')?'index.html':''),import.meta.url);
  const contacts=['mailto:team@flashbox.dk','sms:+4540505488','tel:+4540505488','https://wa.me/4540505488'];
  const {access}=await import('node:fs/promises');
  for(const page of pages){
    const dom=new JSDOM(await readFile(file(page),'utf8'),{url:origin+page});
    t.after(()=>dom.window.close());
    const d=dom.window.document;
    const ids=[...d.querySelectorAll('[id]')].map(e=>e.id);
    assert.equal(new Set(ids).size,ids.length,page);
    const found=new Set();
    for(const node of d.querySelectorAll('[href],[src],[poster]')){
      for(const attr of ['href','src','poster']){
        if(!node.hasAttribute(attr))continue;
        const u=new URL(node.getAttribute(attr),d.baseURI);
        if(u.origin!==origin){
          assert(contacts.includes(u.href.split('?')[0]),u.href);
          found.add(u.protocol);
          continue;
        }
        await access(file(u.pathname));
        if(u.hash)assert(d.getElementById(u.hash.slice(1)),u.href);
      }
    }
    if(['/', '/om-os/', '/beregner/', '/beregner.html'].includes(page)){
      for(const protocol of ['tel:', 'mailto:', 'sms:']) assert(found.has(protocol),page+protocol);
    }
  }
});

test('P&T shows the estimate, then six weeks and the guarantee, on slide 3', async () => {
 const dir = new URL('../praesentation/pt-k7q3/', import.meta.url);
 const html = await readFile(new URL('index.html', dir), 'utf8');
 const script = await readFile(new URL('deck.js', dir), 'utf8');
 const dom = new JSDOM(html, {url:'https://flashbox.test/praesentation/pt-k7q3/#3',runScripts:'outside-only'});
 const {window} = dom;
 const el = id => window.document.getElementById(id);
 try {
  window.__model = model;
  window.__setup = setupCalculator;
  window.eval(script.replace(/^import \* as model from '[^']+';/m, 'const model = window.__model;')
   .replace(/^import \{ setupCalculator \} from '[^']+';/m, 'const setupCalculator = window.__setup;'));
  const enter = value => {
   el('gaester').value = value;
   el('gaester').dispatchEvent(new window.Event('input'));
  };
  enter('1.200');
  assert.equal(el('annual').textContent, 'Ca. 14.600 kr.');
  assert.equal(el('perNight').textContent, '18');
  assert.equal(el('prints').textContent, '3.744');
  assert(el('trial').hidden && el('firstYear').hidden);
  el('next').click();
  assert.equal(el('count').textContent, '3 / 4');
  assert(!el('trial').hidden && !el('firstYear').hidden);
  assert.equal(el('initialIncome').textContent, 'Ca. 3.370 kr.');
  assert.match(el('firstYear').textContent, /16\.400 kr\./);
  assert.match(el('trial').textContent, /mindst 3\.500 kr\./);
  enter('1.600');
  assert.equal(el('initialIncome').textContent, 'Ca. 4.493 kr.');
  assert.match(el('trial').textContent, /mindst 3\.500 kr\./);
  el('next').click();
  assert.equal(el('count').textContent, '4 / 4');
  el('prev').click();
  assert(!el('trial').hidden);
  el('prev').click();
  assert(el('trial').hidden);
  el('showTrial').click();
  assert(!el('trial').hidden);
  enter('');
  assert.equal(el('annual').textContent, '—');
  assert.equal(el('initialIncome').textContent, '—');
 } finally { window.close(); }
});

test('Back restores one consistent calculator entry and preserves the shared URL and unrelated history state', async t=>{
  const f=await fixture('?aftale=partner&gaester=500&naetter=2');
  t.after(f.close);
  const w=f.dom.window, url=w.location.href;
  w.history.replaceState({other:7},'');
  f.input('gaester','998');
  f.input('naetter','3');
  f.input('aftale','normal');
  assert.equal(w.location.href,url);
  assert.equal(w.history.length,1);
  assert.equal(w.history.state.other,7);
  f.byId('gaester').value='500';
  f.byId('aftale').value='partner';
  w.dispatchEvent(new w.PageTransitionEvent('pageshow'));
  await new Promise(resolve=>w.setTimeout(resolve,0));
  assert.equal(f.byId('gaester').value,'998');
  assert.equal(f.byId('aftale').value,'normal');
  assert.equal(f.byId('annualResult').textContent,'25.500–47.400 kr.');
  assert.match(decodeURIComponent(f.byId('smsLead').href),/998 gæster.*3 aftener/);
});

test('public calculator uses the public rates even after form restoration or unavailable history', async t=>{
  const f=await fixture('?gaester=500');
  t.after(f.close);
  const w=f.dom.window;
  w.history.replaceState=()=>{throw new w.DOMException('blocked','SecurityError')};
  f.byId('aftale').value='partner';
  f.input('gaester','600');
  assert.equal(f.byId('annualResult').textContent,'8.200–15.200 kr.');
  assert.equal(f.byId('aftale').value,'normal');
  assert(f.byId('internalDetails').hidden);
});

test('short FAQ keeps eligibility, monthly statements, quarterly payouts and stop rights',async t=>{
 const dom=new JSDOM(await readFile(new URL('../index.html',import.meta.url),'utf8'));
 t.after(()=>dom.window.close());
 const faq=dom.window.document.querySelector('#faq');
 const copy=faq.textContent.replace(/\s+/g,' ');
 assert.ok(faq.querySelectorAll('details').length<=6);
 assert.match(copy,/mindst 1\.000 gæstebesøg om ugen/);
 assert.match(copy,/opgørelse hver måned.*pengene hvert kvartal/i);
 assert.doesNotMatch(copy,/bankdag|garantitillæg|42 dage|14 dage/i);
 assert.match(copy,/stoppe når som helst/i);
 assert.match(copy,/henter boksen inden for en uge/);
 assert.match(copy,/Aftalen fortsætter, til en af os siger op/);
 assert.match(faq.querySelector('#til-hvem').textContent,/Boksen fylder ikke en tom klub/);
 assert.doesNotMatch(copy,/120 køb/);
});

test('both calculator modes leave assumptions collapsed until requested',async t=>{
  for (const suffix of ['', '&aftale=partner']) {
    const f=await fixture('?gaester=1200&naetter=2'+suffix);
    t.after(f.close);
    const details=f.byId('method');
    assert.equal(details.tagName,'DETAILS');
    assert.equal(details.open,false);
    assert.equal(details.querySelector('summary').textContent,'Sådan regner vi');
    for(const id of ['continuation','termsDescription','firstYearResult','purchasesNightResult'])
      assert(details.contains(f.byId(id)),id);
    const results=f.byId('calculationResults').cloneNode(true);
    results.querySelector('#method').remove();
    assert.match(results.textContent,/kr\. om måneden/);
    assert.equal(details.querySelectorAll('#annualPrintsResult').length,1);
    assert.doesNotMatch(results.textContent,/reklame|fotostrips/i);
    assert.equal(details.hidden,false);
    details.open=true;
    f.input('naetter','0');
    assert.equal(details.hidden,true);
    f.input('naetter','2');
    assert.equal(details.hidden,false);
    assert.equal(details.open,false);
    assert.doesNotMatch(results.textContent,/%|52 ugers|3 køb pr|kalendermåned|14 dages/);
    details.open=true;
    f.input('gaester','');
    assert.equal(details.open,false);
    assert.equal(f.byId('termsDescription').textContent,'');
  }
});

test('contact links and calculator fallbacks match the offer on each page',async t=>{
  for (const route of ['index.html','om-os/index.html','beregner/index.html','beregner.html']){
    const dom=new JSDOM(await readFile(new URL('../'+route,import.meta.url),'utf8'));
    t.after(()=>dom.window.close());
    const doc=dom.window.document;
    const sms=decodeURIComponent(doc.querySelector('a[href^="sms:"]').href);
    if(route==='om-os/index.html'){
      assert.match(doc.querySelector('.team img').alt,/Jesper og Robert/);
      assert.match(doc.querySelector('#kontakt').textContent,/gratis og uforpligtende/i);
      assert.match(sms,/kigge forbi.*hvor boksen kan stå/);
    }else{
      assert.doesNotMatch(sms,/kigge forbi/);
      if(route.startsWith('beregner')){
        assert.equal(doc.querySelector('.calc-lead h2').textContent,'Vil I have et personligt bud?');
        assert.equal(doc.querySelector('.calc-lead p').textContent,'Send os klubbens navn og by.');
        assert.match(sms,/Kan vi få et personligt bud på, hvad vi kan tjene/);
      }
    }
  }
});
