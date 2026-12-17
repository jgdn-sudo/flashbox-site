import * as model from './calculator.js?v=20261217-1';
const $=id=>document.getElementById(id);
const number=n=>new Intl.NumberFormat('da-DK',{maximumFractionDigits:0}).format(n);
// 11/12 (Jesper): beregneren skal kunne skimmes. Runde tal, ét hovedtal, ingen startbonus offentligt.
const round=step=>n=>Math.round(n/step)*step;
const params=new URLSearchParams(location.search);
const openNote=$('taxLabel').textContent;
const guestParam=params.get('gaester')?.trim();
if(guestParam!==undefined){
  // Keep old links using 600.0 or 600.00. Three digits following a dot
  // are a Danish thousands group and must go through the shared parser.
  // Single-line inputs strip embedded line breaks, merging separate numbers.
  $('gaester').value=/[\r\n]/.test(guestParam)?'':guestParam.replace(/^([0-9]+)\.0{1,2}$/,'$1');
}
const nightsParam=params.get('naetter')?.trim();
if(nightsParam!==undefined){
  $('naetter').value=/^\d+(?:\.0+)?$/.test(nightsParam)?String(Number(nightsParam)):'';
}
const AGREEMENTS={normal:model.STANDARD_TERMS,partner:model.LAUNCH_PARTNER_TERMS};
// 7/12 (Jesper): ingen satser eller lanceringspartner offentligt. Aftalevalg, satser og første år med startbonus kun via ?aftale=partner (mødebrug).
const internal=params.get('aftale')==='partner';
$('aftale').value=internal?'partner':'normal';
if(internal){
  $('aftaleField').hidden=false;
  // Mødevisningen beholder både køb og fotostrips under “Sådan regner vi”.
  $('method').insertBefore($('printEstimate'),$('continuation'));
  const robots=document.querySelector('meta[name="robots"]')||document.createElement('meta');
  robots.name='robots';robots.content='noindex,nofollow';document.head.append(robots);
}
const terms=()=>internal&&$('aftale').value==='partner'?AGREEMENTS.partner:AGREEMENTS.normal;
function read(guests){
  if(guests===null||!$('naetter').checkValidity())return null;
  try{return model.calculateRange(guests,Number($('naetter').value),2,terms());}catch{return null;}
}
function updateSms(guestCount){
  const link=$('smsLead');if(!link)return;
  const guests=guestCount===null?'[antal]':number(guestCount);
  const nights=$('naetter').checkValidity()?$('naetter').value:'[antal]';
  const text=`Hej Flashbox! Vi er [klubbens navn] i [by]. Vi har ca. ${guests} gæster pr. aften og åbent ${nights} ${nights==='1'?'aften':'aftener'} om ugen. Hvornår kan I kigge forbi og se, hvor boksen kan stå?`;
  link.href='sms:+4540505488?&body='+encodeURIComponent(text);
}
const OUTPUTS=['annualResult','monthlyResult','purchasesNightResult','annualPrintsResult','firstYearResult'];
function render(){
  if(!internal)$('aftale').value='normal';
  const guestField=$('gaester'), guests=model.parseGuests(guestField.value);
  const invalid=guests===null&&guestField.value!=='';
  guestField.setCustomValidity(invalid?model.GUEST_ERROR:'');
  guestField.setAttribute('aria-invalid',String(invalid));
  updateSms(guests);
  const data=read(guests);$('calculationError').hidden=!!data;$('calculationResults').hidden=!data;
  const closed=data?.nights===0;
  $('continuation').textContent=model.continuationNote(data);
  $('taxLabel').textContent=closed?'Ingen åbningsaftener valgt. Vælg mindst én aften for at se et estimat.':openNote;
  $('printEstimate').hidden=closed||!data;
  $('method').hidden=closed||!data;
  if ($('method').hidden) $('method').open=false;
  $('internalDetails').hidden=!internal||closed||!data;
  $('termsDescription').textContent=internal&&data&&!closed?[model.rangeRates(data),model.termsDescription(terms())].filter(Boolean).join(' '):'';
  $('calculationError').textContent=$('naetter').value===''?'Vælg antal aftener om ugen.':
    $('gaester').value===''?'Skriv antal gæster for at se jeres tal.':model.GUEST_ERROR;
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
// WebKit can restore only some form fields after Back. Keep the three
// choices together on this history entry, without altering the shared URL.
function edit(){
  render();
  const values={path:location.pathname+location.search, guests:$('gaester').value, nights:$('naetter').value, deal:$('aftale').value};
  try{
    history.replaceState({...history.state,flashboxCalculator:values},'');
  }catch{ /* The browser may disallow history updates. The calculator still works. */ }
}
for(const id of ['aftale','gaester','naetter']){
  $(id).addEventListener('input',edit);
  $(id).addEventListener('change',edit);
}
$('calculatorInputs').addEventListener('submit',event=>event.preventDefault());
function restore(){
  const state=history.state?.flashboxCalculator;
  if(state?.path===location.pathname+location.search&&typeof state.guests==='string'&&
    !/[\r\n]/.test(state.guests)&&typeof state.nights==='string'&&/^[0-7]?$/.test(state.nights)){
    $('gaester').value=state.guests;
    $('naetter').value=state.nights;
    $('aftale').value=internal&&state.deal==='partner'?'partner':'normal';
  }
  render();
}
// Native form restoration may finish just after pageshow.
window.addEventListener('pageshow',()=>window.setTimeout(restore,0));
restore();
