import * as model from './calculator.js?v=20261207d-public';
const $=id=>document.getElementById(id);
const number=n=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:0}).format(n);
// 11/12 (Jesper): beregneren skal kunne skimmes. Runde tal, ét hovedtal, ingen startbonus offentligt.
const round=step=>n=>Math.round(n/step)*step;
const params=new URLSearchParams(location.search);
for(const id of ['gaester','naetter']){
  const value=params.get(id);if(value!==null&&value.trim()!==''&&Number.isFinite(Number(value)))$(id).value=value;
}
const AGREEMENTS={normal:model.STANDARD_TERMS,partner:model.LAUNCH_PARTNER_TERMS};
// 7/12 (Jesper): ingen satser eller lanceringspartner offentligt. Aftalevalg, satser og første år med startbonus kun via ?aftale=partner (mødebrug).
const internal=AGREEMENTS[params.get('aftale')]&&params.get('aftale')!=='normal';
if(AGREEMENTS[params.get('aftale')])$('aftale').value=params.get('aftale');
if(internal){
  $('aftaleField').hidden=false;$('internalDetails').hidden=false;
  const robots=document.querySelector('meta[name="robots"]')||document.createElement('meta');
  robots.name='robots';robots.content='noindex,nofollow';document.head.append(robots);
}
const terms=()=>AGREEMENTS[$('aftale').value]||model.STANDARD_TERMS;
function read(){
  if(!['gaester','naetter'].every(id=>$(id).value!==''&&$(id).checkValidity()))return null;
  try{return model.calculateRange(Number($('gaester').value),Number($('naetter').value),2,terms());}catch{return null;}
}
function updateSms(){
  const link=$('smsLead');if(!link)return;
  const guests=$('gaester').value!==''&&$('gaester').checkValidity()?number(Number($('gaester').value)):'[antal]';
  const nights=Number($('naetter').value);
  const text=`Hej Flashbox! Vi er [klubbens navn] i [by]. Vi har ca. ${guests} gæster pr. aften og åbent ${nights} ${nights===1?'aften':'aftener'} om ugen. Kan vi få et personligt bud på, hvad vi kan tjene?`;
  link.href='sms:+4540505488?&body='+encodeURIComponent(text);
}
const OUTPUTS=['annualResult','monthlyResult','purchasesNightResult','annualPrintsResult','firstYearResult'];
function render(){
  updateSms();
  const data=read();$('calculationError').hidden=!!data;$('calculationResults').hidden=!data;
  $('termsDescription').textContent=internal?model.termsDescription(terms()):'';
  $('calculationError').textContent=$('gaester').value===''?'Skriv antal gæster for at se jeres tal.':'Skriv gyldige tal for at se jeres tal.';
  if(!data){for(const id of OUTPUTS)$(id).textContent='—';return;}
  const span=(field,fmt)=>{
    const low=fmt(data.low[field]),high=fmt(data.high[field]);
    return low===high?number(low):number(low)+'–'+number(high);
  };
  $('annualResult').textContent=span('annual',round(100))+' kr.';
  $('monthlyResult').textContent=span('annual',n=>round(10)(n/12))+' kr. om måneden';
  $('purchasesNightResult').textContent=span('purchasesPerNight',Math.round);
  $('annualPrintsResult').textContent=span('annualPrints',round(100));
  $('firstYearResult').textContent=span('firstYearAnnual',round(100))+' kr.';
}
for(const id of ['aftale','gaester','naetter']){
  $(id).addEventListener('input',render);
  $(id).addEventListener('change',render);
}
$('calculatorInputs').addEventListener('submit',event=>event.preventDefault());
render();
