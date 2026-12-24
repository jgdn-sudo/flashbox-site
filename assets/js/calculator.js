export const PRICE=39;
export const VAT_RATE=0.25;
export const NET_PRICE=PRICE/(1+VAT_RATE);
export const INITIAL_WEEKS=6;
export const BASE_USAGE_PERCENT=3;
export const OPEN_WEEKS=52;
const MIN_WEEKLY_GUESTS=1000;
export const RANGE_LOW=0.7;
export const RANGE_HIGH=1.3;
// Parse the guest field as written in Danish, before a browser can coerce
// the "1.000" used on our shortcut buttons to the decimal number one.
export function parseGuests(raw) {
  if(typeof raw!=='string')return null;
  const text=raw.trim();
  if(!/^(?:[0-9]+|[1-9][0-9]{0,2}[. \u00a0\u202f][0-9]{3})$/.test(text))return null;
  const guests=Number(text.replace(/[. \u00a0\u202f]/,''));
  return guests<=100000?guests:null;
}
export const GUEST_ERROR='Skriv et helt antal gæster fra 0 til 100.000, fx 1000 eller 1.000.';
// Terms mirror Notion's register. Amounts are excl. VAT; the initial period is 42 days. The tier counts paid
// purchases per calendar quarter: 750, or 250 a month on average.
export const STANDARD_TERMS=Object.freeze({
  initialShare:0.40,
  share:0.20,
  minimumInitialIncome:2500,
  volumeTier:Object.freeze({minimumPurchases:750,share:0.25})
});
export const LAUNCH_PARTNER_TERMS=Object.freeze({
  initialShare:0.50,
  share:0.25,
  minimumInitialIncome:3500,
  volumeTier:Object.freeze({minimumPurchases:750,share:0.30})
});
const pct=n=>Math.round(n*100)+' %';
const kr=(n,d=0)=>new Intl.NumberFormat('da-DK',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n)+' kr.';
export function termsDescription(terms=STANDARD_TERMS){
  checkTerms(terms);
  const tier=terms.volumeTier;
  const tierDescription=tier
    ? ' Fra uge 7 stiger andelen til '+pct(tier.share)+', når boksen i gennemsnit har mindst '+tier.minimumPurchases/3+' betalte køb om måneden efter refusioner. Det gøres op pr. kvartal, altså '+tier.minimumPurchases+' køb i et helt kvartal, og gælder alle kvartalets køb efter opstartsperioden. Køb i de første seks uger tæller med og beholder deres oprindelige sats. I det første kvartal tilpasses grænsen efter antal dage. Estimatet bruger et gennemsnitligt kvartal.'
    : '';
  const regularRate=tier?'som udgangspunkt '+pct(terms.share):pct(terms.share);
  return 'Beregneren tager udgangspunkt i tre køb pr. 100 gæstebesøg og viser et spænd fra 70 til 130 % af det forventede antal køb, som Fotonbox’ offentlige beregner. Spændet er valgt i modellen, ikke målt usikkerhed. Jeres andel beregnes af salget ekskl. moms. Vi bruger '+pct(terms.initialShare)+' de første seks uger og '+regularRate+' de følgende 46 uger, svarende til '+kr(NET_PRICE*terms.initialShare,2)+' og '+kr(NET_PRICE*terms.share,2)+' pr. køb efter moms.'+tierDescription+' Indtjeningsgarantien er '+kr(terms.minimumInitialIncome)+' ekskl. moms for alle 42 dage. Stopper I tidligere, beregnes garantien forholdsmæssigt frem til og med den dag, I giver besked. I hver ende af spændet medregnes kun den nødvendige forskel op til minimum.';
}
export const DISPLAY_TERMS={
  label:'Beløb efter moms og før skat. Egne eventuelle udgifter er ikke fratrukket.',
  description:termsDescription(STANDARD_TERMS)
};
function checkTerms(terms){
  const ok=terms&&[terms.initialShare,terms.share,terms.minimumInitialIncome].every(Number.isFinite)&&terms.initialShare>=0&&terms.initialShare<=1&&terms.share>=0&&terms.share<=1&&terms.minimumInitialIncome>=0;
  if(!ok)throw new RangeError('Invalid terms');
  const tier=terms.volumeTier;
  if(tier!==undefined&&(!tier||!Number.isInteger(tier.minimumPurchases)||tier.minimumPurchases<=0||!Number.isFinite(tier.share)||tier.share<terms.share||tier.share>1))throw new RangeError('Invalid volume tier');
}
function ongoingShare(annualPurchases,terms){
  const tier=terms.volumeTier;
  return tier&&annualPurchases/4>=tier.minimumPurchases?tier.share:terms.share;
}
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateYearFromPurchases(purchases,terms=STANDARD_TERMS){
  checkTerms(terms);
  if(!Number.isFinite(purchases)||purchases<0)throw new RangeError('Invalid purchases');
  return cents(purchases*NET_PRICE*ongoingShare(purchases,terms));
}
// Keep whole weekly visits all the way through pricing. Rounding the nightly
// average first can move a club across the 750-purchase boundary.
export function calculateScenario(count,nights,usagePercent,terms=STANDARD_TERMS,period='night'){
  checkTerms(terms);
  if(!Number.isInteger(count)||count<0||count>100000||!Number.isInteger(nights)||nights<0||nights>7||
     !Number.isFinite(usagePercent)||usagePercent<0||usagePercent>100||
     !['night','week'].includes(period)||(period==='week'&&nights===0))throw new RangeError('Invalid scenario');
  const weeklyGuests=period==='week'?count:count*nights;
  const guests=period==='week'?count/nights:count;
  const weeklyPurchases=weeklyGuests*usagePercent/100;
  const purchasesPerNight=nights===0?0:weeklyPurchases/nights;
  const annualPurchases=weeklyPurchases*OPEN_WEEKS;
  const share=ongoingShare(annualPurchases,terms);
  const annual=cents(annualPurchases*NET_PRICE*share);
  const initialRaw=weeklyPurchases*INITIAL_WEEKS*NET_PRICE*terms.initialShare;
  const topupRaw=nights>0?Math.max(0,terms.minimumInitialIncome-initialRaw):0;
  const ongoingRaw=weeklyPurchases*NET_PRICE*(OPEN_WEEKS-INITIAL_WEEKS)*share;
  const initialIncome=cents(initialRaw),guaranteeTopUp=cents(topupRaw);
  const initialTotal=cents(initialRaw+topupRaw),ongoingFirstYear=cents(ongoingRaw);
  const firstYearAnnual=cents(initialRaw+topupRaw+ongoingRaw);
  return {guests,weeklyGuests,nights,usagePercent,purchasesPerNight,annualPurchases,share,annual,
    initialIncome,guaranteeTopUp,initialTotal,ongoingFirstYear,firstYearAnnual};
}
export function calculateRange(count,nights,peoplePerPurchase=2,terms=STANDARD_TERMS,period='night'){
  if(!Number.isFinite(peoplePerPurchase)||peoplePerPurchase<1||peoplePerPurchase>2)throw new RangeError('Invalid print recipients');
  const scenario=rate=>{
    const result=calculateScenario(count,nights,rate,terms,period);
    return {...result,annualPrints:result.annualPurchases*2,annualLogoVisits:result.annualPurchases*peoplePerPurchase};
  };
  const base=scenario(BASE_USAGE_PERCENT);
  return {guests:base.guests,weeklyGuests:base.weeklyGuests,nights,peoplePerPurchase,base,
    low:scenario(BASE_USAGE_PERCENT*70/100),high:scenario(BASE_USAGE_PERCENT*130/100)};
}

// Only meeting displays show rates. Each end of a range is priced independently.
export function rangeRates(range){
  if(!range?.nights)return '';
  const low=pct(range.low.share),high=pct(range.high.share);
  return low===high?'Begge skøn bruger '+low+'.':'Lavt skøn bruger '+low+', højt skøn '+high+'.';
}

export function continuationNote(range,{includeTerms=true}={}){
  if(!range?.nights)return '';
  const lines=[];
  if(range.weeklyGuests<MIN_WEEKLY_GUESTS){
    lines.push('Vi søger klubber med mindst '+MIN_WEEKLY_GUESTS.toLocaleString('da-DK')+' gæstebesøg om ugen.');
  }
  lines.push('Årstallet forudsætter '+OPEN_WEEKS+' ugers drift.');
  if(includeTerms)lines.push('Efter prøveperioden ser vi på de faktiske køb sammen. Derefter kan Flashbox stoppe med 14 dages varsel. I kan stoppe når som helst.');
  return lines.join(' ');
}

/** Public fine print without share percentages (Jesper 7/12): the rates come in the meeting and the agreement. */
export function publicTermsDescription(terms=STANDARD_TERMS){
  return 'Beregneren tager udgangspunkt i tre køb pr. 100 gæstebesøg og viser et spænd fra 70 til 130 % af det forventede antal køb. Spændet er valgt i modellen, ikke målt usikkerhed. Jeres andel beregnes af salget ekskl. moms. Estimatet bruger et gennemsnit. Den faktiske andel afhænger af antallet af betalte køb efter refusioner pr. boks i hvert kvartal. Indtjeningsgarantien er '+kr(terms.minimumInitialIncome)+' ekskl. moms for alle 42 dage. Stopper I tidligere, beregnes garantien forholdsmæssigt frem til og med den dag, I giver besked. Jeres præcise andel står i tilbuddet.';
}
