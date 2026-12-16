import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PRICE,NET_PRICE,STANDARD_TERMS,LAUNCH_PARTNER_TERMS,DISPLAY_TERMS,termsDescription,calculateScenario,calculateRange,calculateYearFromPurchases} from '../assets/js/calculator.js';
const STD=STANDARD_TERMS,LP=LAUNCH_PARTNER_TERMS;

test('approved after-VAT amounts per purchase for standard and launch-partner terms',()=>{
 assert.equal(PRICE,39);assert.equal(NET_PRICE,31.2);
 assert.deepEqual({...STD},{initialShare:0.40,share:0.20,minimumInitialIncome:2500,volumeTier:{minimumPurchases:250,share:0.25}});
 assert.deepEqual({...LP},{initialShare:0.50,share:0.25,minimumInitialIncome:3500,volumeTier:{minimumPurchases:250,share:0.30}});
 assert.equal(NET_PRICE*STD.initialShare,12.48);assert.equal(NET_PRICE*STD.share,6.24);
 assert.equal(NET_PRICE*LP.initialShare,15.6);assert.equal(Math.round(NET_PRICE*LP.share*100)/100,7.8);
 for(const terms of [STD,LP])assert(Object.isFrozen(terms)&&Object.isFrozen(terms.volumeTier));
});
test('standard terms are the default: 600 guests, two nights, three per hundred',()=>{
 const s=calculateScenario(600,2,3);assert.deepEqual(s,calculateScenario(600,2,3,STD));
 assert.equal(s.purchasesPerNight,18);assert.equal(s.annualPurchases,1872);
 // 216 purchases x 12.48 = 2,695.68 already exceeds the 2,500 floor, so no top-up.
 assert.equal(s.initialIncome,2695.68);assert.equal(s.guaranteeTopUp,0);assert.equal(s.initialTotal,2695.68);
 assert.equal(s.ongoingFirstYear,10333.44);assert.equal(s.firstYearAnnual,13029.12);assert.equal(s.annual,11681.28);
});
test('launch-partner terms: 600 guests, two nights, three per hundred is about 16,400',()=>{
 const s=calculateScenario(600,2,3,LP);
 assert.equal(s.initialIncome,3369.6);assert.equal(s.guaranteeTopUp,130.4);assert.equal(s.initialTotal,3500);
 // 3,500 + 1,656 purchases x 7.80
 assert.equal(s.ongoingFirstYear,12916.8);assert.equal(s.firstYearAnnual,16416.8);assert.equal(s.annual,14601.6);
 assert.equal(calculateRange(600,2,2,LP).base.firstYearAnnual,16416.8);
});
test('standard guarantee tops up to 2,500 when the initial share is lower',()=>{
 const s=calculateScenario(500,2,3);
 // 15 x 2 x 6 = 180 purchases x 12.48 = 2,246.40; top-up 253.60; then 15 x 2 x 46 = 1,380 x 6.24
 assert.equal(s.initialIncome,2246.4);assert.equal(s.guaranteeTopUp,253.6);assert.equal(s.initialTotal,2500);
 assert.equal(s.ongoingFirstYear,8611.2);assert.equal(s.firstYearAnnual,11111.2);
});
test('guarantee is only a top-up and is not added when the share is larger',()=>{
 const s=calculateScenario(1000,2,4);assert.equal(s.initialIncome,5990.4);assert.equal(s.guaranteeTopUp,0);assert.equal(s.initialTotal,5990.4);assert.equal(s.firstYearAnnual,34694.4);
 const l=calculateScenario(1000,2,4,LP);assert.equal(l.guaranteeTopUp,0);assert.equal(l.initialTotal,7488);assert.equal(l.firstYearAnnual,41932.8);
});
test('closed scenario carries no guarantee or annual revenue',()=>{
 for(const terms of [STD,LP]){
  const {low,base,high}=calculateRange(1000,0,2,terms);
  for(const s of [low,base,high]){
   for(const field of ['purchasesPerNight','annualPurchases','annualPrints','annual','initialTotal','firstYearAnnual']){
    assert.equal(s[field],0,field);
   }
  }
 }
});
test('zero purchases during an otherwise open full-period scenario has only the conditional minimum',()=>{
 const s=calculateScenario(600,2,0);assert.equal(s.initialIncome,0);assert.equal(s.guaranteeTopUp,2500);assert.equal(s.firstYearAnnual,2500);assert.equal(s.annual,0);
 const l=calculateScenario(600,2,0,LP);assert.equal(l.guaranteeTopUp,3500);assert.equal(l.firstYearAnnual,3500);
});
test('range follows the reference 3 percent and 70 to 130 percent, before guarantee top-ups',()=>{
 const r=calculateRange(600,2,2);assert.equal(r.low.firstYearAnnual,9733.41);assert.equal(r.high.firstYearAnnual,16937.86);assert(Math.abs(r.low.annualPurchases-1310.4)<1e-9);assert(Math.abs(r.high.annualLogoVisits-4867.2)<1e-9);assert(Math.abs(calculateRange(600,2,1).high.annualLogoVisits-2433.6)<1e-9);assert(Math.abs(calculateRange(600,2,1).high.annualPrints-4867.2)<1e-9);assert.equal(calculateRange(600,2,1).high.firstYearAnnual,r.high.firstYearAnnual);
 const l=calculateRange(600,2,2,LP);assert.equal(l.low.firstYearAnnual,12541.76);assert.equal(l.high.firstYearAnnual,21172.32);
});
test('invalid values cannot produce misleading numeric results',()=>{
 for(const [g,n,r]of [[NaN,2,3],[600,Infinity,3],[-1,2,3],[600,8,3],[600,1.5,3],[600,2,-1],[600,2,101],[100001,2,3]])assert.throws(()=>calculateScenario(g,n,r));
 for(const people of [NaN,0,3])assert.throws(()=>calculateRange(600,2,people));assert.throws(()=>calculateYearFromPurchases(-1));
 for(const terms of [null,{},{initialShare:0.4,share:1.2,minimumInitialIncome:2500},{initialShare:0.4,share:0.2,minimumInitialIncome:-1},{initialShare:NaN,share:0.2,minimumInitialIncome:2500}])assert.throws(()=>calculateScenario(600,2,3,terms));
});
test('standard tier applies to all ordinary purchases from a monthly average of 250, never to the first 42 days',()=>{
 assert.equal(calculateYearFromPurchases(150*12),11232);
 assert.equal(calculateYearFromPurchases(249*12),18645.12);
 assert.equal(calculateYearFromPurchases(250*12),23400);
 assert.equal(calculateYearFromPurchases(251*12),23493.6);
 assert.equal(calculateYearFromPurchases(400*12),37440);
 assert.equal(calculateYearFromPurchases(30*2*52),24336);
 const above=calculateScenario(1000,2,3);
 assert.equal(above.annual,24336);
 assert.equal(above.initialIncome,4492.8);
 assert.equal(above.ongoingFirstYear,21528);
 assert.equal(above.firstYearAnnual,26020.8);
 assert.equal(calculateYearFromPurchases(1656,LP),12916.8);
});
test('launch partner gets 30 percent of all purchases at 250 per month',()=>{
 assert.equal(calculateYearFromPurchases(249*12,LP),23306.4);
 assert.equal(calculateYearFromPurchases(250*12,LP),28080);
 assert.equal(calculateYearFromPurchases(251*12,LP),28192.32);
 const above=calculateScenario(1000,2,3,LP);
 assert.equal(above.annual,29203.2);
 assert.equal(above.initialIncome,5616);
 assert.equal(above.ongoingFirstYear,25833.6);
 assert.equal(above.firstYearAnnual,31449.6);
});
test('terms descriptions state the figures of each term set',()=>{
 assert.equal(DISPLAY_TERMS.description,termsDescription(STD));
 for(const text of ['40 % de første seks uger og som udgangspunkt 20 % de følgende 46 uger','12,48 kr. og 6,24 kr.','Indtjeningsgarantien er 2.500 kr.','Fra uge 7 stiger andelen til 25 %'])assert(DISPLAY_TERMS.description.includes(text),text);
 const lp=termsDescription(LP);for(const text of ['25 % de følgende 46 uger','15,60 kr. og 7,80 kr.','Fra uge 7 stiger andelen til 30 %','Indtjeningsgarantien er 3.500 kr.'])assert(lp.includes(text),text);
 for(const terms of [STD,LP]){
  const description=termsDescription(terms);
  for(const text of ['kalendermåned med mindst 250 betalte køb pr. boks efter refusioner','Køb i de første seks uger tæller med','gennemsnitlige antal køb pr. måned','frem til og med den dag, I giver besked'])assert(description.includes(text),text);
 }
});
test('both old and canonical calculator URLs contain the same controls',async()=>{
 const page=await readFile(new URL('../beregner/index.html',import.meta.url),'utf8');assert.equal(page,await readFile(new URL('../beregner.html',import.meta.url),'utf8'));
 for(const id of ['gaester','naetter','annualResult','monthlyResult','firstYearResult'])assert(page.includes('id="'+id+'"'));
 // 11/12 (Jesper): no first-six-weeks breakdown and no foreign cases on the public calculator.
 assert(!page.includes('Casenes momsgrundlag'));assert(!page.includes('id="initialResult"'));assert(!/startbonus/i.test(page.replace(/<div class="calc-internal"[\s\S]*?<\/div>/,'')));assert(!page.includes('id="venue"'));assert(!page.includes('app.notion.com'));
 assert(page.includes('id="aftale"'));assert(page.includes('<option value="normal" selected>Normal aftale</option>'));assert(page.includes('id="aftaleField" hidden'));assert(!page.includes('lanceringspartner i hver by'));assert(!/15 %/.test(page));
});
test('the site has working canonical calculator links and no calculator form on the homepage',async()=>{
 const page=await readFile(new URL('../index.html',import.meta.url),'utf8');assert(page.includes('href="/beregner/"'));assert(!page.includes('id="gaester"'));assert(!page.includes('24.336'));
 assert(page.includes('2.500&nbsp;kr.'));// 7/12 (Jesper): ingen procenter eller lanceringspartner på forsiden; satserne kommer i mødet og aftalen.
 assert(!page.includes('3.500&nbsp;kr.'));assert(!page.includes('Første klub i hver by'));assert(!/\d&nbsp;%/.test(page));
 assert(page.includes('href="sms:+4540505488?&amp;body='));assert(page.includes('0,83&nbsp;m²'));assert(page.includes('<h1>En fotoboks, der tjener penge til jeres natklub.</h1>'));assert(page.includes('<h3>I betaler intet. I&nbsp;bliver betalt.</h3>'));assert(page.includes('Indtjeningsgaranti · de første seks uger'));assert(page.includes('<summary>Hvad er indtjeningsgarantien?</summary>'));assert(page.includes('Det skal vi bruge fra jer'));assert(page.includes('Til klubber med fyldte aftener'));assert(page.includes('Sådan kommer boksen op hos jer'));assert(page.includes('Mindst 500 gæster på en typisk aften'));assert(page.includes('<h3>Gratis reklame</h3>'));assert(!page.includes('minde fra aftenen med jeres logo'));assert.equal((page.match(/<\/h1>/g)||[]).length,1);assert(!/[^&]nbsp;/.test(page));assert(!page.includes('strøm'));
});
test('meeting decks: public-standard deck and the Pigen & Trompeten launch-partner deck',async()=>{
 const std=await readFile(new URL('../praesentation/std-r8n2/index.html',import.meta.url),'utf8');
 const pt=await readFile(new URL('../praesentation/pt-k7q3/index.html',import.meta.url),'utf8');
 assert(std.includes('data-terms="standard"'));assert(std.includes('Mindst 2.500 kr.'));assert(!/(?<!\d)3\.500/.test(std));
 assert(pt.includes('data-terms="launch-partner"'));
 assert.equal((pt.match(/<section class="slide/g)||[]).length,4);
 assert.match(pt,/id="trial" hidden[\s\S]*id="initialIncome"[\s\S]*mindst 3\.500 kr\.[\s\S]*data-n="4" aria-label="Placering"/);
 for(const page of [std,pt]){
  const front=page.replace(/<details id="method"[\s\S]*?<\/details>/,'');
  assert.doesNotMatch(front,/\d+\s*%|250 betalte|månedsgennemsnit|52 ugers drift/);
  assert.match(page,/<summary>Sådan regner vi<\/summary>/);
  assert.match(page,/månedsgennemsnit.*kalendermåned/);
  assert.match(page,/forholdsmæssigt frem til og med den dag, I giver besked/);
 }
});

test('large-volume range exactly follows reference multipliers when no guarantee top-up applies',()=>{
 const result=calculateRange(1000,7);
 assert.equal(result.low.firstYearAnnual,Math.round(result.base.firstYearAnnual*0.7*100)/100);
 assert.equal(result.high.firstYearAnnual,Math.round(result.base.firstYearAnnual*1.3*100)/100);
 assert.equal(result.low.guaranteeTopUp,0);
 assert.equal(result.high.guaranteeTopUp,0);
});

test('calculator pages ask for a tailored estimate by sms with the entered numbers',async()=>{
 for(const file of ['../beregner/index.html','../beregner.html']){const page=await readFile(new URL(file,import.meta.url),'utf8');assert(page.includes('id="smsLead"'));assert(page.includes('Skriv en sms'));assert(!page.includes('Skriv til os på WhatsApp'));}
});

test('weekly visits feed each scenario once, without rounding to whole nightly averages',()=>{
  for(const terms of [STD,LP]){
    for (const n of [1,2,3,7]) {
      assert.deepEqual(calculateRange(1000*n,n,2,terms,'week'),calculateRange(1000,n,2,terms));
      const a=calculateRange(1923,n,2,terms,'week');
      const b=calculateRange(1924,n,2,terms,'week');
      assert.equal(a.base.share,terms.share);
      assert.equal(b.base.share,terms.volumeTier.share);
      assert.equal(b.low.share,terms.share);
      assert.equal(a.high.share,terms.volumeTier.share);
      assert.equal(b.base.annualPurchases,1924*3/100*52);
      assert.equal(b.base.purchasesPerNight,1924*3/100/n);
      assert.equal(b.base.initialIncome,Math.round(1924*3*6*NET_PRICE*terms.initialShare)/100);
    }
    for (const value of [-1,0.5,NaN,100001]) assert.throws(()=>calculateRange(value,2,2,terms,'week'));
    assert.throws(()=>calculateRange(500,0,2,terms,'week'));
    assert.throws(()=>calculateRange(500,1,2,terms,'month'));
  }
  const example=calculateRange(1200,2,2,LP,'week').base;
  assert.equal(example.initialTotal,3500);
  assert.equal(example.guaranteeTopUp,130.4);
  assert.equal(calculateRange(3000,2,2,LP,'week').base.initialTotal,8424);
});
