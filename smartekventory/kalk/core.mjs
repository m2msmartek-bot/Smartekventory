// smartekventory.calculator.core: Kanalvertrag, Altdaten und eBay-Planung.
import * as amazon from './amazon-core.mjs?v=20261127-2';
export const VERSION = 2;
export const FIELDS = amazon.FIELDS;
export const parseNumber = amazon.parseNumber;
export const csvCell = amazon.csvCell;
export const CHANNELS = {fba:'Amazon FBA',fbm:'Amazon Eigenversand',ebay:'eBay Eigenversand'};
export const EBAY_FIELDS = {
  ebaySalePrice:['eBay-Verkaufspreis je Stück inkl. USt.',0,1000000],
  ebayShippingRevenue:['Kundenversand je Bestellung inkl. USt.',0,1000000],
  ebayItemsPerOrder:['Gleiche Artikel je Bestellung',1,10000],
  ebayReferralRate:['eBay-Provision',0,100],
  ebayThreshold:['Provisionsstaffel bis Bestellwert brutto',0,10000000000],
  ebayUpperRate:['Provision oberhalb der Staffel',0,100],
  ebayOrderFee:['Feste eBay-Gebühr je Bestellung netto',0,1000000],
  ebayAdRate:['Werbequote vom eBay-Bruttoumsatz',0,100],
  ebayAdCost:['Zusätzliches Werbebudget je Stück netto',0,1000000],
  ebayShipping:['Porto je Bestellung netto',0,1000000],
  ebayPackaging:['Verpackung je Bestellung netto',0,1000000],
  ebayHandling:['Handling je Bestellung netto',0,1000000],
  ebayStorage:['Lager je Stück netto',0,1000000],
  ebayReturnRate:['eBay-Retourenquote',0,100],
  ebayReturnCost:['Zusatzkosten je eBay-Retoure netto',0,1000000],
  ebayOtherCost:['Weitere eBay-Kosten je Stück netto',0,1000000],
  ebayUnits:['eBay-Absatz je Monat',0,10000000],
  ebayFixedCosts:['Zugeordnete eBay-Fixkosten je Monat netto',0,10000000],
};
const ebayBlank = () => Object.fromEntries(Object.keys(EBAY_FIELDS).map(key=>[key,'']));
export function activeChannels(state) {
  return [...(state.amazonEnabled!==false?['fba','fbm']:[]),...(state.ebayEnabled===true?['ebay']:[])];
}
export function example() {
  return {...amazon.example(),schemaVersion:2,amazonEnabled:true,ebayEnabled:false,
    ebaySalePrice:'29,90',ebayShippingRevenue:'0',ebayItemsPerOrder:'1',ebayReferralRate:'12',
    ebayThreshold:'0',ebayUpperRate:'0',ebayOrderFee:'0,45',ebayAdRate:'5',ebayAdCost:'0',
    ebayShipping:'4,20',ebayPackaging:'0,45',ebayHandling:'0,80',ebayStorage:'0,10',
    ebayReturnRate:'3',ebayReturnCost:'6',ebayOtherCost:'0,20',ebayUnits:'250',ebayFixedCosts:'39'};
}
export function emptyState() {
  return {...amazon.emptyState(),...ebayBlank(),schemaVersion:2,amazonEnabled:true,ebayEnabled:false};
}
export function validate(state) {
  const active=activeChannels(state),errors={},values={};
  const a=state.amazonEnabled!==false?amazon.validate(state):{valid:false,errors:{},values:{}};
  if(state.amazonEnabled!==false) Object.assign(errors,a.errors);
  Object.assign(values,a.values);
  const e={valid:false,errors:{},values:{}};
  if(state.ebayEnabled===true) {
    for(const [key,[label,min,max]] of Object.entries({...Object.fromEntries(['taxRate','purchaseCost','targetMargin'].map(key=>[key,FIELDS[key]])),...EBAY_FIELDS})) {
      if(key==='ebayUpperRate' && parseNumber(state.ebayThreshold)===0 && state[key]==='') {e.values[key]=0;continue;}
      const n=parseNumber(state[key]);
      if(!Number.isFinite(n)||n<min||n>max||(['ebayItemsPerOrder','ebayUnits'].includes(key)&&!Number.isInteger(n))) e.errors[key]=`${label}: ${['ebayItemsPerOrder','ebayUnits'].includes(key)?'ganze Zahl':'Zahl'} zwischen ${min} und ${max} eingeben.`;
      else e.values[key]=n;
    }
    if(e.values.ebaySalePrice===0)e.errors.ebaySalePrice='eBay-Verkaufspreis muss größer als 0 sein.';
    e.valid=!Object.keys(e.errors).length;
    Object.assign(errors,e.errors); Object.assign(values,e.values);
  }
  if(!active.length)errors.channels='Mindestens Amazon oder eBay für die Kalkulation auswählen.';
  for(const key of ['length','width','height','weight'])if(state[key]!==''&&state[key]!=null) {
    const n=parseNumber(state[key]);if(!Number.isFinite(n)||n<0||n>1000000)errors[key]='Bitte eine gültige positive Maßangabe eingeben.';
  }
  return {valid:active.length>0&&!Object.keys(errors).length,errors,values,checks:{amazon:a,ebay:e},active};
}
function ebayUnit(v,price=v.ebaySalePrice) {
  const quantity=v.ebayItemsPerOrder,gross=price+v.ebayShippingRevenue/quantity,net=gross/(1+v.taxRate/100);
  const orderGross=gross*quantity;
  const percentage=v.ebayThreshold>0
    ?(Math.min(orderGross,v.ebayThreshold)*v.ebayReferralRate+Math.max(0,orderGross-v.ebayThreshold)*v.ebayUpperRate)/100/quantity
    :gross*v.ebayReferralRate/100;
  const orderFee=v.ebayOrderFee/quantity,referral=percentage+orderFee;
  const ads=gross*v.ebayAdRate/100+v.ebayAdCost,returns=v.ebayReturnRate/100*v.ebayReturnCost;
  const logistics=(v.ebayShipping+v.ebayPackaging+v.ebayHandling)/quantity+v.ebayStorage;
  const cost=v.purchaseCost+referral+ads+returns+v.ebayOtherCost+logistics,contribution=net-cost;
  return {gross,net,tax:gross-net,percentage,orderFee,referral,ads,returns,logistics,cost,contribution,
    purchase:v.purchaseCost,other:v.ebayOtherCost,sellingFee:0,price,shippingRevenue:v.ebayShippingRevenue/quantity,
    margin:net>0?contribution/net*100:null,roi:v.purchaseCost>0?contribution/v.purchaseCost*100:null,
    adHeadroom:Math.max(0,contribution+ads),adBreakEven:gross>0?(contribution+ads)/gross*100:null,
    monthlyRevenue:net*v.ebayUnits,monthlyContribution:contribution*v.ebayUnits,
    monthlyAfterFixed:contribution*v.ebayUnits-v.ebayFixedCosts,fixedCosts:v.ebayFixedCosts};
}
export function ebayPriceForMargin(v,target=0) {
  const kink=v.ebayThreshold>0?(v.ebayThreshold-v.ebayShippingRevenue)/v.ebayItemsPerOrder:0;
  const bands=kink>0?[[0,kink,v.ebayReferralRate],[kink,Infinity,v.ebayUpperRate]]
    :[[0,Infinity,v.ebayThreshold>0?v.ebayUpperRate:v.ebayReferralRate]];
  const balance=price=>{const r=ebayUnit(v,price);return r.contribution-r.net*target/100;};
  for(const [lo,hi,rate] of bands) {
    const slope=(1-target/100)/(1+v.taxRate/100)-(rate+v.ebayAdRate)/100;
    const atLo=balance(lo);
    if(atLo<0&&slope<=0)continue;
    const candidate=atLo>=0?lo:lo-atLo/slope;
    if(candidate>hi+1e-9)continue;
    let cents=Math.max(0,Math.ceil((candidate-1e-9)*100));
    if(balance(cents/100)<-1e-9 && slope>0)cents++;
    if(cents/100<=hi+1e-9&&balance(cents/100)>=-1e-9)return cents/100;
  }
  return null;
}
export function calculate(state) {
  const check=validate(state),result={...check,fba:null,fbm:null,ebay:null,winner:null,difference:null};
  if(check.checks.amazon.valid) {
    const old=amazon.calculate(state),v=old.values;
    for(const ch of ['fba','fbm'])result[ch]={...old[ch],price:v.salePrice,shippingRevenue:v.shippingRevenue,purchase:v.purchaseCost,
      other:v.otherCost,sellingFee:v.sellingFee,fixedCosts:v.fixedCosts,percentage:old[ch].referral,orderFee:0};
    result.difference=old.difference;
  }
  if(check.checks.ebay.valid) {
    const v=check.checks.ebay.values;
    result.ebay={...ebayUnit(v),breakEvenPrice:ebayPriceForMargin(v),targetPrice:ebayPriceForMargin(v,v.targetMargin)};
  }
  const available=check.active.filter(ch=>result[ch]);
  result.hasResults=available.length>0;
  if(check.valid&&available.length>1) {
    const ranked=[...available].sort((a,b)=>result[b].contribution-result[a].contribution);
    result.winner=Math.abs(result[ranked[0]].contribution-result[ranked[1]].contribution)<.005?'equal':ranked[0];
  }
  return result;
}
export function scenario(state,percent) {
  const patch={...state};
  if(state.amazonEnabled!==false)patch.salePrice=String(parseNumber(state.salePrice)*(1+percent/100));
  if(state.ebayEnabled===true)patch.ebaySalePrice=String(parseNumber(state.ebaySalePrice)*(1+percent/100));
  return calculate(patch);
}
export function sanitizeState(raw) {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Ungültige Kalkulation.');
  const legacy=raw.schemaVersion===undefined;
  if(!legacy&&raw.schemaVersion!==2)throw Error('Kalkulationsversion wird nicht unterstützt.');
  const state={};
  for(const key of ['name','sku','asin','notes','length','width','height','weight',...Object.keys(FIELDS)]) {
    if(typeof raw[key]!=='string'&&typeof raw[key]!=='number')throw Error(`Feld ${key} fehlt oder ist ungültig.`);
    state[key]=String(raw[key]);
    if(state[key].length>(key==='notes'?3000:300))throw Error('Ein Eingabefeld ist zu lang.');
  }
  if(!legacy&&(typeof raw.amazonEnabled!=='boolean'||typeof raw.ebayEnabled!=='boolean'))throw Error('Kanalauswahl ist ungültig.');
  state.schemaVersion=2;state.amazonEnabled=legacy?true:raw.amazonEnabled;state.ebayEnabled=legacy?false:raw.ebayEnabled;state.demo=raw.demo===true;
  for(const key of Object.keys(EBAY_FIELDS)) {
    const value=legacy?'':raw[key];
    if(typeof value!=='string'&&typeof value!=='number')throw Error(`Feld ${key} fehlt oder ist ungültig.`);
    state[key]=String(value);if(state[key].length>40)throw Error('Ein eBay-Eingabefeld ist zu lang.');
  }
  if(raw.erpSource!==undefined) {
    // Reuse the original provenance validator without changing its contract.
    const source=amazon.sanitizeState({...amazon.example(),erpSource:raw.erpSource}).erpSource;
    state.erpSource=source;
  }
  const check=validate(state);if(!check.valid)throw Error(Object.values(check.errors)[0]);
  return state;
}
export function parseImport(text) {
  if(text.length>1000000)throw Error('Die Datei ist zu groß (maximal 1 MB).');
  const raw=JSON.parse(text);
  if(raw?.format!=='mm-smartek-calculator'||![1,2].includes(raw.version))throw Error('Bitte eine JSON-Datei aus diesem Kalkulator wählen (Version 1 oder 2).');
  if(!Array.isArray(raw.calculations)||!raw.calculations.length||raw.calculations.length>50)throw Error('Die Datei muss 1 bis 50 Kalkulationen enthalten.');
  if(raw.version===2&&raw.calculations.some(row=>row.state?.schemaVersion!==2))throw Error('Kanalzuordnung in der Datei fehlt.');
  return raw.calculations.map(row=>sanitizeState(row.state));
}
