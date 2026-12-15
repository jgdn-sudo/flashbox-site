import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as model from '../assets/js/calculator.js';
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
test('calculator shows one rounded yearly range, the month and two small stats, and no startbonus publicly',async()=>{const f=await fixture('?gaester=600');try{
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
 assert.equal(f.byId('method'),null);assert.equal(f.byId('personer'),null);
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
 assert.match(f.byId('termsDescription').textContent,/30 %.*250 betalte køb efter refusioner/);
}finally{f.close()}});
test('the sms link carries the entered guests and nights',async()=>{const f=await fixture('?gaester=600&naetter=3');try{
 const href=decodeURIComponent(f.byId('smsLead').getAttribute('href'));
 assert(href.startsWith('sms:+4540505488?&body='));assert(href.includes('ca. 600 gæster pr. aften og åbent 3 aftener om ugen'));assert(href.includes('personligt bud'));
}finally{f.close();}});
test('the calculator shows purchases per night and calls the prints fotostrips',async()=>{const f=await fixture('?gaester=500&naetter=2');try{
 assert.equal(f.byId('purchasesNightResult').textContent,'11–20');
 assert(f.dom.window.document.body.textContent.includes('fotostrips med jeres logo om året'));
}finally{f.close();}});

test('P&T shows the estimate, then six weeks and the guarantee, on slide 3', async () => {
 const dir = new URL('../praesentation/pt-k7q3/', import.meta.url);
 const html = await readFile(new URL('index.html', dir), 'utf8');
 const script = await readFile(new URL('deck.js', dir), 'utf8');
 const dom = new JSDOM(html, {url:'https://flashbox.test/praesentation/pt-k7q3/#3',runScripts:'outside-only'});
 const {window} = dom;
 const el = id => window.document.getElementById(id);
 try {
  window.__model = model;
  window.eval(script.replace(/^import \* as model from '[^']+';/m, 'const model = window.__model;'));
  const enter = value => {
   el('gaester').value = value;
   el('gaester').dispatchEvent(new window.Event('input'));
  };
  enter('600');
  assert.equal(el('annual').textContent, 'Ca. 14.600 kr.');
  assert.equal(el('perNight').textContent, '18');
  assert.equal(el('prints').textContent, '3.744');
  assert(el('trial').hidden && el('firstYear').hidden);
  el('next').click();
  assert.equal(el('count').textContent, '3 / 4');
  assert(!el('trial').hidden && !el('firstYear').hidden);
  assert.equal(el('initialIncome').textContent, 'Ca. 3.370 kr.');
  assert.match(el('firstYear').textContent, /16\.400 kr\./);
  assert.match(el('trial').textContent, /Mindst 3\.500 kr\./);
  enter('800');
  assert.equal(el('initialIncome').textContent, 'Ca. 4.493 kr.');
  assert.match(el('trial').textContent, /Mindst 3\.500 kr\./);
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
