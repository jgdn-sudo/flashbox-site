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
test('calculator shows annual and monthly estimates with optional detail collapsed',async()=>{const f=await fixture('?gaester=600');try{
 // 8/12 (Jesper): the big number is an ordinary year; the first year with startbonus is the small line.
 assert.equal(f.byId('annualResult').textContent,'8.177 til 15.186 kr.');
 assert.equal(f.byId('monthlyResult').textContent,'681 til 1.265 kr. pr. måned i gennemsnit');
 assert.equal(f.byId('firstYearResult').textContent,'9.733 til 16.938 kr.');
 // 7/12: the public fine print has no share percentages.
 assert.match(f.byId('termsDescription').textContent,/Indtjeningsgarantien er 2\.500 kr\./);assert(!/\d+ % (de|af alle)/.test(f.byId('termsDescription').textContent));
 assert.match(f.byId('taxLabel').textContent,/Ekskl. moms og før skat/);
 assert.equal(f.byId('method').open,false);
 for(const id of ['nightResult','logoResult','initialResult','regularResult'])assert.equal(f.byId(id).closest('details').id,'method');
 assert.equal(f.byId('calculationError').hidden,true);
 assert.equal(f.byId('annualPrintsResult').textContent,'2.621 til 4.867');
 assert.equal(f.byId('annualPrintsResult').closest('details'),null);
 assert.equal(f.byId('monthlyPrintsResult').textContent,'218 til 406 pr. måned i gennemsnit');
 assert.equal(f.byId('presentationMode'),null);
}finally{f.close()}});
test('calculator needs no venue name and opening presets recalculate',async()=>{const f=await fixture();try{
 assert.equal(f.byId('venueField'),null);assert.equal(f.byId('venue'),null);
 assert.equal(f.byId('naetter').tagName,'SELECT');assert.equal(f.byId('naetter').value,'2');
 f.input('gaester','600');
 f.byId('naetter').value='3';f.byId('naetter').dispatchEvent(new f.dom.window.Event('change',{bubbles:true}));
 const expected=model.calculateRange(600,3);const fmt=n=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:0}).format(n);
 assert.equal(f.byId('annualResult').textContent,fmt(expected.low.annual)+' til '+fmt(expected.high.annual)+' kr.');
 assert.equal(f.byId('firstYearResult').textContent,fmt(expected.low.firstYearAnnual)+' til '+fmt(expected.high.firstYearAnnual)+' kr.');
}finally{f.close()}});
test('invalid inputs hide old estimates and details; zero opening gives zero',async()=>{const f=await fixture();try{
 f.input('gaester','');assert.equal(f.byId('calculationResults').hidden,true);assert.equal(f.byId('calculationError').hidden,false);assert.equal(f.byId('initialResult').textContent,'—');assert.equal(f.byId('logoResult').textContent,'—');
 assert.equal(f.byId('firstYearResult').textContent,'—');
 f.input('gaester','600');f.input('naetter','0');assert.equal(f.byId('annualResult').textContent,'0 kr.');
 assert.equal(f.byId('firstYearResult').textContent,'0 kr.');
 f.input('naetter','8');assert.equal(f.byId('calculationResults').hidden,true);
}finally{f.close()}});
test('existing links restore numerical assumptions in the single simplified view',async()=>{const f=await fixture('?visning=praesentation&gaester=1000&naetter=3&personer=1');try{
 assert.equal(f.byId('gaester').value,'1000');assert.equal(f.byId('naetter').value,'3');assert.equal(f.byId('personer').value,'1');
 assert.equal(f.byId('venueField'),null);assert.equal(f.byId('calculationResults').hidden,false);
}finally{f.close()}});

test('guest count starts empty; prints depend on purchases and clear with the input',async()=>{const f=await fixture();try{
 assert.equal(f.byId('gaester').value,'');assert.equal(f.byId('calculationResults').hidden,true);
 assert.equal(f.byId('annualResult').textContent,'—');assert.equal(f.byId('annualPrintsResult').textContent,'—');
 f.input('gaester','600');assert.equal(f.byId('annualPrintsResult').textContent,'2.621 til 4.867');
 f.input('personer','1');assert.equal(f.byId('annualPrintsResult').textContent,'2.621 til 4.867');
 assert.equal(f.byId('logoResult').textContent,'1.310 til 2.434');
 f.input('gaester','');assert.equal(f.byId('calculationResults').hidden,true);assert.equal(f.byId('annualPrintsResult').textContent,'—');
}finally{f.close()}});

test('normal deal is the default and the deal choice is hidden; ?aftale=partner shows it with the rates',async()=>{const f=await fixture('?gaester=600');try{
 assert.equal(f.byId('aftale').value,'normal');assert.equal(f.byId('aftaleField').hidden,true);
 assert.equal(f.dom.window.document.querySelector('meta[name="robots"]'),null);
 assert(!/20 %|25 %|40 %|50 %/.test(f.byId('termsDescription').textContent));
}finally{f.close()}
 const g=await fixture('?gaester=600&aftale=partner');try{
 assert.equal(g.byId('aftaleField').hidden,false);assert.equal(g.byId('aftale').value,'partner');
 assert.equal(g.dom.window.document.querySelector('meta[name="robots"]').content,'noindex,nofollow');
 const lp=model.calculateRange(600,2,2,model.LAUNCH_PARTNER_TERMS);const fmt=n=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:0}).format(n);
 assert.equal(g.byId('annualResult').textContent,fmt(lp.low.annual)+' til '+fmt(lp.high.annual)+' kr.');
 assert.equal(g.byId('annualResult').textContent,'10.221 til 18.982 kr.');
 assert.equal(g.byId('monthlyResult').textContent,'852 til 1.582 kr. pr. måned i gennemsnit');
 assert.equal(g.byId('firstYearResult').textContent,'12.542 til 21.172 kr.');
 assert.match(g.byId('termsDescription').textContent,/25 % de følgende 46 uger.*3\.500 kr\./);
 g.byId('aftale').value='normal';g.byId('aftale').dispatchEvent(new g.dom.window.Event('change',{bubbles:true}));
 assert.match(g.byId('termsDescription').textContent,/20 % de følgende 46 uger.*2\.500 kr\./);
}finally{g.close()}
});

test('launch partner estimates apply the 30 percent rate only to the scenarios that qualify',async()=>{const f=await fixture('?gaester=1000&aftale=partner');try{
 assert.equal(f.byId('monthlyResult').textContent,'1.420 til 3.164 kr. pr. måned i gennemsnit');
 assert.equal(f.byId('annualResult').textContent,'17.035 til 37.964 kr.');
 assert.equal(f.byId('firstYearResult').textContent,'19.001 til 40.884 kr.');
 assert.match(f.byId('termsDescription').textContent,/30 %.*250 betalte køb efter refusioner/);
}finally{f.close()}});

test('the sms link carries the entered guests and nights',async()=>{const f=await fixture('?gaester=600&naetter=3');try{
 const href=decodeURIComponent(f.byId('smsLead').getAttribute('href'));
 assert(href.startsWith('sms:+4540505488?&body='));assert(href.includes('ca. 600 gæster pr. aften og åbent 3 aftener om ugen'));assert(href.includes('personligt bud'));
}finally{f.close();}});

test('the calculator shows purchases per night and calls the prints fotostrips',async()=>{const f=await fixture('?gaester=500&naetter=2');try{
 assert.equal(f.byId('purchasesNightResult').textContent,'Svarer til 11 til 20 køb på en aften.');
 assert(f.dom.window.document.body.textContent.includes('Fotostrips med jeres logo med hjem pr. år'));
}finally{f.close();}});
