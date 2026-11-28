const VERSION = 1;
const FIELDS = {
  salePrice: ['Verkaufspreis', 0, 1000000], shippingRevenue: ['Versandentgelt des Kunden', 0, 1000000],
  taxRate: ['Umsatzsteuer', 0, 100], purchaseCost: ['Wareneinsatz', 0, 1000000],
  referralRate: ['Verkaufsgebühr', 0, 100], minimumFee: ['Mindestverkaufsgebühr', 0, 1000000],
  sellingFee: ['Weitere Verkaufsgebühr je Stück', 0, 1000000], adRate: ['Werbequote', 0, 100],
  returnRate: ['Retourenquote', 0, 100], returnCost: ['Zusatzkosten je Retoure', 0, 1000000],
  otherCost: ['Sonstige Stückkosten', 0, 1000000], units: ['Absatz pro Monat', 0, 10000000],
  fixedCosts: ['Zugeordnete Fixkosten pro Monat', 0, 10000000], targetMargin: ['Zielmarge', 0, 99.9],
  fbaFee: ['FBA-Versandgebühr', 0, 1000000], fbaInbound: ['FBA-Anlieferung', 0, 1000000],
  fbaPrep: ['FBA-Vorbereitung', 0, 1000000], fbaStorage: ['FBA-Lagerkosten je Monat', 0, 1000000],
  storageMonths: ['Lagerdauer in Monaten', 0, 120], fbmShipping: ['Eigenversand Porto', 0, 1000000],
  fbmPackaging: ['Eigenversand Verpackung', 0, 1000000], fbmHandling: ['Eigenversand Handling', 0, 1000000],
  fbmStorage: ['Eigenversand Lager je Stück', 0, 1000000],
};
const TEXT_FIELDS = ['name', 'sku', 'asin', 'notes'];
const OPTIONAL_FIELDS = ['length', 'width', 'height', 'weight'];
function example() {
  return {name:'Beispielprodukt', sku:'DEMO-001', asin:'', notes:'Frei gewählte Beispielwerte. Gebühren und Kosten vor Verwendung ersetzen.',
    salePrice:'29,90', shippingRevenue:'0', taxRate:'19', purchaseCost:'7,90', referralRate:'15', minimumFee:'0,30',
    sellingFee:'0', adRate:'8', returnRate:'3', returnCost:'6', otherCost:'0,20', units:'250', fixedCosts:'39', targetMargin:'20',
    fbaFee:'3,45', fbaInbound:'0,35', fbaPrep:'0,20', fbaStorage:'0,08', storageMonths:'2',
    fbmShipping:'4,20', fbmPackaging:'0,45', fbmHandling:'0,80', fbmStorage:'0,10',
    length:'22', width:'14', height:'8', weight:'350', demo:true};
}
function emptyState() {
  const state = Object.fromEntries(Object.keys(FIELDS).map(k=>[k,'0']));
  return {...state, name:'Neue Kalkulation', sku:'', asin:'', notes:'', taxRate:'19', targetMargin:'20', units:'100', storageMonths:'1',
    salePrice:'', purchaseCost:'', referralRate:'', fbaFee:'', fbmShipping:'', length:'', width:'', height:'', weight:'', demo:false};
}
function parseNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value !== 'string' || !value.trim()) return NaN;
  let s=value.trim().replace(/[\s\u00a0]/g,'');
  if(s.includes(',')) {
    if(!/^-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/.test(s)) return NaN;
    s=s.replaceAll('.','').replace(',','.');
  } else if(!/^-?\d+(?:\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}
function validate(state) {
  const errors={}, values={};
  for(const [key,[label,min,max]] of Object.entries(FIELDS)) {
    const n=parseNumber(state[key]);
    if(!Number.isFinite(n) || n<min || n>max || (key==='units' && !Number.isInteger(n))) errors[key]=`${label}: ${key==='units'?'ganze Zahl':'Zahl'} zwischen ${min} und ${max} eingeben.`;
    else values[key]=n;
  }
  if(values.salePrice===0) errors.salePrice='Verkaufspreis muss größer als 0 sein.';
  for(const key of OPTIONAL_FIELDS) if(state[key]!=='' && state[key]!=null) {
    const n=parseNumber(state[key]);
    if(!Number.isFinite(n)||n<0||n>1000000) errors[key]='Bitte eine gültige positive Maßangabe eingeben.';
  }
  return {valid:!Object.keys(errors).length, errors, values};
}
function unit(v, channel, price=v.salePrice) {
  const gross=price+v.shippingRevenue, net=gross/(1+v.taxRate/100);
  const referral=Math.max(gross*v.referralRate/100,v.minimumFee);
  const ads=gross*v.adRate/100, returns=v.returnRate/100*v.returnCost;
  const logistics=channel==='fba' ? v.fbaFee+v.fbaInbound+v.fbaPrep+v.fbaStorage*v.storageMonths : v.fbmShipping+v.fbmPackaging+v.fbmHandling+v.fbmStorage;
  const cost=v.purchaseCost+referral+v.sellingFee+ads+returns+v.otherCost+logistics;
  const contribution=net-cost;
  return {gross,net,tax:gross-net,referral,ads,returns,logistics,cost,contribution,
    margin:net>0?contribution/net*100:null, roi:v.purchaseCost>0?contribution/v.purchaseCost*100:null,
    adHeadroom:Math.max(0,contribution+ads), adBreakEven:gross>0?(contribution+ads)/gross*100:null,
    monthlyRevenue:net*v.units, monthlyContribution:contribution*v.units, monthlyAfterFixed:contribution*v.units-v.fixedCosts};
}
// The minimum fee creates two price regions. Bisection handles both, including
// customer-paid shipping. A ceiling to cents prevents a loss-making displayed price.
function priceForMargin(v, channel, target=0) {
  const slope=(1-target/100)/(1+v.taxRate/100)-(v.referralRate+v.adRate)/100;
  if(slope<=0) return null;
  const balance=price=>{const r=unit(v,channel,price);return r.contribution-r.net*target/100;};
  if(balance(0)>=0) return 0;
  let hi=1; while(balance(hi)<0 && hi<1e12) hi*=2;
  if(balance(hi)<0) return null;
  let lo=0;for(let i=0;i<90;i++){const mid=(hi+lo)/2;if(balance(mid)>=0)hi=mid;else lo=mid;}
  let cents=Math.ceil((hi-1e-9)*100);if(balance(cents/100)<-1e-9)cents++;
  return cents/100;
}
function calculate(state) {
  const check=validate(state);if(!check.valid)return {...check, fba:null, fbm:null};
  const v=check.values, result={...check};
  for(const channel of ['fba','fbm']) result[channel]={...unit(v,channel),breakEvenPrice:priceForMargin(v,channel),targetPrice:priceForMargin(v,channel,v.targetMargin)};
  result.difference=result.fba.contribution-result.fbm.contribution;
  result.winner=Math.abs(result.difference)<0.005?'equal':result.difference>0?'fba':'fbm';
  return result;
}
function scenario(state,percent) {return calculate({...state,salePrice:String(parseNumber(state.salePrice)*(1+percent/100))});}
function sanitizeState(raw) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw))throw new Error('Ungültige Kalkulation.');
  const state={};
  for(const key of [...TEXT_FIELDS,...OPTIONAL_FIELDS,...Object.keys(FIELDS)]) {
    const value=raw[key];
    if(typeof value!=='string' && typeof value!=='number')throw new Error(`Feld ${key} fehlt oder ist ungültig.`);
    state[key]=String(value);
    if(state[key].length>(key==='notes'?3000:300))throw new Error('Ein Eingabefeld ist zu lang.');
  }
  state.demo=raw.demo===true;
  if(raw.erpSource!==undefined){
    const s=raw.erpSource;
    if(!s||s.system!=='ERP Core Pro'||typeof s.workspaceId!=='string'||s.workspaceId.length>200||typeof s.productId!=='string'||s.productId.length>80||!Number.isSafeInteger(s.productRevision)||s.productRevision<1||typeof s.capturedAt!=='string'||s.capturedAt.length>80||!Number.isFinite(Date.parse(s.capturedAt))||!Number.isSafeInteger(s.salePriceCents)||s.salePriceCents<0||s.salePriceCents>100000000||(s.purchaseCostCents!==null&&(!Number.isSafeInteger(s.purchaseCostCents)||s.purchaseCostCents<0||s.purchaseCostCents>100000000))||(s.supplierProductId!==null&&(typeof s.supplierProductId!=='string'||s.supplierProductId.length>200)))throw new Error('ERP-Herkunft ist ungültig.');
    state.erpSource={system:s.system,workspaceId:s.workspaceId,productId:s.productId,productRevision:s.productRevision,capturedAt:s.capturedAt,salePriceCents:s.salePriceCents,purchaseCostCents:s.purchaseCostCents,supplierProductId:s.supplierProductId};
  }
  const check=validate(state);if(!check.valid)throw new Error(Object.values(check.errors)[0]);
  return state;
}
function parseImport(text) {
  if(text.length>1000000)throw new Error('Die Datei ist zu groß (maximal 1 MB).');
  const raw=JSON.parse(text);
  if(raw?.format!=='mm-smartek-calculator' || raw.version!==VERSION)throw new Error('Bitte eine JSON-Datei aus diesem Kalkulator wählen (Version 1).');
  if(!Array.isArray(raw.calculations)||!raw.calculations.length||raw.calculations.length>50)throw new Error('Die Datei muss 1 bis 50 Kalkulationen enthalten.');
  return raw.calculations.map(entry=>sanitizeState(entry.state));
}
function csvCell(value) {if(typeof value==='number'&&Number.isFinite(value))return '"'+String(value).replace('.',',')+'"';let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}

export { VERSION, FIELDS, example, emptyState, parseNumber, validate, calculate, scenario, sanitizeState, parseImport, csvCell };
