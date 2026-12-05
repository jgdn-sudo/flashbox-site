export const PRICE=39;
export const VAT_RATE=0.25;
export const NET_PRICE=PRICE/(1+VAT_RATE);
export const INITIAL_WEEKS=6;
export const BASE_USAGE_PERCENT=3;
export const RANGE_LOW=0.7;
export const RANGE_HIGH=1.3;
// Terms mirror Notion's register (5 December 2026). Standard applies to every club and the public site;
// launch partner applies only to Pigen & Trompeten. Amounts are excl. VAT; the initial period is 42 days.
export const STANDARD_TERMS=Object.freeze({initialShare:0.40,share:0.20,minimumInitialIncome:2500});
export const LAUNCH_PARTNER_TERMS=Object.freeze({initialShare:0.50,share:0.25,minimumInitialIncome:3500});
const pct=n=>Math.round(n*100)+' %';
const kr=(n,d=0)=>new Intl.NumberFormat('da-DK',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n)+' kr.';
export function termsDescription(terms=STANDARD_TERMS){
  checkTerms(terms);
  return 'Beregneren tager udgangspunkt i tre køb pr. 100 gæstebesøg og viser 70 til 130 % af den beregnede andel fra køb, som Fotonbox’ offentlige beregner. Spændet er valgt i modellen, ikke målt usikkerhed. Gæsten betaler 39 kr. inkl. moms. Efter 25 % moms er beregningsgrundlaget 31,20 kr. pr. køb. Vi bruger '+pct(terms.initialShare)+' de første seks uger og '+pct(terms.share)+' de følgende 46 uger, svarende til '+kr(NET_PRICE*terms.initialShare,2)+' og '+kr(NET_PRICE*terms.share,2)+' pr. køb efter moms. Minimumsgarantien er '+kr(terms.minimumInitialIncome)+' efter moms i de første seks uger ved aftalt drift. Garantien skaleres ikke med spændet: I hver ende medregnes kun den nødvendige forskel op til minimum. Den lægges ikke oveni hele andelen.';
}
export const DISPLAY_TERMS={
  label:'Beløb efter moms og før skat. Egne eventuelle udgifter er ikke fratrukket.',
  description:termsDescription(STANDARD_TERMS)
};
function checkTerms(terms){
  const ok=terms&&[terms.initialShare,terms.share,terms.minimumInitialIncome].every(Number.isFinite)&&terms.initialShare>=0&&terms.initialShare<=1&&terms.share>=0&&terms.share<=1&&terms.minimumInitialIncome>=0;
  if(!ok)throw new RangeError('Invalid terms');
}
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
export function calculateYearFromPurchases(purchases,terms=STANDARD_TERMS){
  checkTerms(terms);
  if(!Number.isFinite(purchases)||purchases<0)throw new RangeError('Invalid purchases');
  return cents(purchases*NET_PRICE*terms.share);
}
export function calculateScenario(guests,nights,usagePercent,terms=STANDARD_TERMS){
  checkTerms(terms);
  if(![guests,nights,usagePercent].every(Number.isFinite)||!Number.isInteger(guests)||!Number.isInteger(nights)||guests<0||guests>100000||nights<0||nights>7||usagePercent<0||usagePercent>100)throw new RangeError('Invalid scenario');
  const purchasesPerNight=guests*usagePercent/100;
  const annualPurchases=purchasesPerNight*nights*52;
  const annual=calculateYearFromPurchases(annualPurchases,terms);
  const initialPurchases=purchasesPerNight*nights*INITIAL_WEEKS;
  const initialRaw=initialPurchases*NET_PRICE*terms.initialShare;
  const topupRaw=nights>0?Math.max(0,terms.minimumInitialIncome-initialRaw):0;
  const ongoingRaw=purchasesPerNight*nights*NET_PRICE*(52-INITIAL_WEEKS)*terms.share;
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
