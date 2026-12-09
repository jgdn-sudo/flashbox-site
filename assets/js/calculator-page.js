import * as model from './calculator.js?v=20261207d-public';
const $=id=>document.getElementById(id);
const number=(n,d=0)=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:d}).format(n);
const params=new URLSearchParams(location.search);
for(const id of ['gaester','naetter','personer']){
  const value=params.get(id);if(value!==null&&value.trim()!==''&&Number.isFinite(Number(value)))$(id).value=value;
}
const AGREEMENTS={normal:model.STANDARD_TERMS,partner:model.LAUNCH_PARTNER_TERMS};
// 7/12 (Jesper): ingen satser eller lanceringspartner offentligt. Valget og den fulde tekst med satser vises kun via ?aftale=partner (mødebrug).
const internal=AGREEMENTS[params.get('aftale')]&&params.get('aftale')!=='normal';
if(AGREEMENTS[params.get('aftale')])$('aftale').value=params.get('aftale');
if(internal){
  $('aftaleField').hidden=false;
  const robots=document.querySelector('meta[name="robots"]')||document.createElement('meta');
  robots.name='robots';
  robots.content='noindex,nofollow';
  document.head.append(robots);
}
const terms=()=>AGREEMENTS[$('aftale').value]||model.STANDARD_TERMS;
function read(){
  const ids=['gaester','naetter','personer'];
  if(!ids.every(id=>$(id).value!==''&&$(id).checkValidity()))return null;
  const guests=Number($('gaester').value),nights=Number($('naetter').value),people=Number($('personer').value);
  try{return {...model.calculateRange(guests,nights,people,terms()),people};}catch{return null;}
}
function updateSms(){
  const link=$('smsLead');if(!link)return;
  const guests=$('gaester').value!==''&&$('gaester').checkValidity()?number(Number($('gaester').value)):'[antal]';
  const nights=Number($('naetter').value);
  const text=`Hej Flashbox! Vi er [klubbens navn] i [by]. Vi har ca. ${guests} gæster pr. aften og åbent ${nights} ${nights===1?'aften':'aftener'} om ugen. Kan vi få et personligt bud på, hvad vi kan tjene?`;
  link.href='sms:+4540505488?&body='+encodeURIComponent(text);
}
function render(){
  updateSms();
  const data=read();$('calculationError').hidden=!!data;$('calculationResults').hidden=!data;
  $('taxLabel').textContent='Ekskl. moms og før skat.';
  $('termsDescription').textContent=internal?model.termsDescription(terms()):model.publicTermsDescription(terms());
  $('calculationError').textContent=$('gaester').value===''?'Indtast antal gæster pr. åbningsaften for at se estimatet.':'Udfyld gyldige tal for at se beregningen.';
  if(!data){for(const id of ['annualResult','monthlyResult','firstYearResult','annualPrintsResult','monthlyPrintsResult','initialResult','topupResult','regularResult','logoResult','logoMonthly','nightResult','annualPurchases','purchasesNightResult'])$(id).textContent='—';return;}
  const span=(field,format=number)=>{
    const low=data.low[field],high=data.high?.[field];
    if(!Number.isFinite(low))return '—';return high===undefined||Math.abs(high-low)<0.005?format(low):format(low)+' til '+format(high);
  };
  const cash=field=>span(field,n=>number(n))+' kr.';
  const monthlyCash=field=>span(field,n=>number(n/12))+' kr.';
  $('annualResult').textContent=cash('annual');
  $('monthlyResult').textContent=monthlyCash('annual')+' pr. måned i gennemsnit';
  $('purchasesNightResult').textContent='Svarer til '+span('purchasesPerNight')+' køb på en aften.';
  $('firstYearResult').textContent=cash('firstYearAnnual');
  $('annualPrintsResult').textContent=span('annualPrints');
  $('monthlyPrintsResult').textContent=span('annualPrints',n=>number(n/12))+' pr. måned i gennemsnit';
  $('logoResult').textContent=span('annualLogoVisits');
  $('logoMonthly').textContent=span('annualLogoVisits',n=>number(n/12))+' pr. måned i gennemsnit. Gentagne gæster kan tælle med.';
  $('nightResult').textContent=span('purchasesPerNight',n=>number(n,1));
  $('annualPurchases').textContent=span('annualPurchases')+' køb pr. år';
  $('initialResult').textContent=cash('initialTotal');$('topupResult').textContent=cash('guaranteeTopUp');$('regularResult').textContent=cash('annual');
}
for(const id of ['aftale','gaester','naetter','personer']){
  $(id).addEventListener('input',render);
  $(id).addEventListener('change',render);
}
$('calculatorInputs').addEventListener('submit',event=>event.preventDefault());
render();
