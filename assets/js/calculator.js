export const PRICE=39;
export const VAT_RATE=0.25;
export const NET_PRICE=PRICE/(1+VAT_RATE);
export const INITIAL_WEEKS=6;
export const BASE_USAGE_PERCENT=3;
export const OPEN_WEEKS=52;
const MIN_GUESTS=500;
const CONTINUATION_PURCHASES=120;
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
// Terms mirror Notion's register. Amounts are excl. VAT; the initial period is 42 days.
export const STANDARD_TERMS=Object.freeze({
  initialShare:0.40,
  share:0.20,
  minimumInitialIncome:2500,
  volumeTier:Object.freeze({minimumPurchases:250,share:0.25})
});
export const LAUNCH_PARTNER_TERMS=Object.freeze({
  initialShare:0.50,
  share:0.25,
  minimumInitialIncome:3500,
  volumeTier:Object.freeze({minimumPurchases:250,share:0.30})
});
const pct=n=>Math.round(n*100)+' %';
const kr=(n,d=0)=>new Intl.NumberFormat('da-DK',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n)+' kr.';
export function termsDescription(terms=STANDARD_TERMS){
  checkTerms(terms);
  const tier=terms.volumeTier;
  const tierDescription=tier
    ? ' Fra uge 7 stiger andelen til '+pct(tier.share)+' af alle køb efter opstartsperioden i en kalendermåned med mindst '+tier.minimumPurchases+' betalte køb pr. boks efter refusioner. Køb i de første seks uger tæller med i månedens antal og beholder deres oprindelige sats. Estimatet bruger det gennemsnitlige antal køb pr. måned.'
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
  return tier&&annualPurchases/12>=tier.minimumPurchases?tier.share:terms.share;
}
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateYearFromPurchases(purchases,terms=STANDARD_TERMS){
  checkTerms(terms);
  if(!Number.isFinite(purchases)||purchases<0)throw new RangeError('Invalid purchases');
  return cents(purchases*NET_PRICE*ongoingShare(purchases,terms));
}
export function calculateScenario(guests,nights,usagePercent,terms=STANDARD_TERMS){
  checkTerms(terms);
  if(![guests,nights,usagePercent].every(Number.isFinite)||!Number.isInteger(guests)||!Number.isInteger(nights)||guests<0||guests>100000||nights<0||nights>7||usagePercent<0||usagePercent>100)throw new RangeError('Invalid scenario');
  const purchasesPerNight=nights===0?0:guests*usagePercent/100;
  const annualPurchases=purchasesPerNight*nights*OPEN_WEEKS;
  const share=ongoingShare(annualPurchases,terms);
  const annual=cents(annualPurchases*NET_PRICE*share);
  const initialPurchases=purchasesPerNight*nights*INITIAL_WEEKS;
  const initialRaw=initialPurchases*NET_PRICE*terms.initialShare;
  const topupRaw=nights>0?Math.max(0,terms.minimumInitialIncome-initialRaw):0;
  const ongoingRaw=purchasesPerNight*nights*NET_PRICE*(OPEN_WEEKS-INITIAL_WEEKS)*share;
  const initialIncome=cents(initialRaw),guaranteeTopUp=cents(topupRaw);
  const initialTotal=cents(initialRaw+topupRaw),ongoingFirstYear=cents(ongoingRaw);
  const firstYearAnnual=cents(initialRaw+topupRaw+ongoingRaw);
  return {guests,nights,usagePercent,purchasesPerNight,annualPurchases,annual,initialIncome,guaranteeTopUp,initialTotal,ongoingFirstYear,firstYearAnnual};
}
export function calculateRange(guests,nights,peoplePerPurchase=2,terms=STANDARD_TERMS){
  if(!Number.isFinite(peoplePerPurchase)||peoplePerPurchase<1||peoplePerPurchase>2)throw new RangeError('Invalid print recipients');
  const withLogo=scenario=>({...scenario,annualPrints:scenario.annualPurchases*2,annualLogoVisits:scenario.annualPurchases*peoplePerPurchase});
  return {guests,nights,peoplePerPurchase,base:withLogo(calculateScenario(guests,nights,BASE_USAGE_PERCENT,terms)),low:withLogo(calculateScenario(guests,nights,BASE_USAGE_PERCENT*70/100,terms)),high:withLogo(calculateScenario(guests,nights,BASE_USAGE_PERCENT*130/100,terms))};
}

// § 7 applies to actual purchases after the trial. A forecast can explain the rule,
// never decide which months count or whether a particular box will be removed.
export function continuationNote(range){
  if(!range?.nights)return '';
  const lines=[];
  if(range.guests<MIN_GUESTS){
    lines.push('Vi søger i øjeblikket klubber med mindst '+MIN_GUESTS+' gæster på en typisk aften.');
  }
  if(range.high.annualPurchases/12<CONTINUATION_PURCHASES){
    lines.push('Selv det høje skøn ligger i gennemsnit under grænsen.');
  }
  lines.push('Årstallet forudsætter '+OPEN_WEEKS+' ugers drift. Ved under '+CONTINUATION_PURCHASES+' køb om måneden efter prøveperioden tager vi boksen ned med 14 dages varsel. Det er de faktiske køb, der tæller.');
  return lines.join(' ');
}

/** Public fine print without share percentages (Jesper 7/12): the rates come in the meeting and the agreement. */
export function publicTermsDescription(terms=STANDARD_TERMS){
  return 'Beregneren tager udgangspunkt i tre køb pr. 100 gæstebesøg og viser et spænd fra 70 til 130 % af det forventede antal køb. Spændet er valgt i modellen, ikke målt usikkerhed. Jeres andel beregnes af salget ekskl. moms. Estimatet bruger et månedsgennemsnit. Den faktiske andel afhænger af antallet af betalte køb efter refusioner pr. boks i hver kalendermåned. Indtjeningsgarantien er '+kr(terms.minimumInitialIncome)+' ekskl. moms for alle 42 dage. Stopper I tidligere, beregnes garantien forholdsmæssigt frem til og med den dag, I giver besked. Jeres præcise andel står i tilbuddet.';
}
