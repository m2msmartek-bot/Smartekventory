import {VERSION,FIELDS,EBAY_FIELDS,CHANNELS,sanitizeState,calculate,csvCell,parseNumber} from './core.mjs?v=20261127-2';
export const STORAGE='mm-smartek-calculations-v2',DRAFT='mm-smartek-calculator-draft-v2';
export function loadSaved(storage) {
  const raw=storage.getItem(STORAGE)??storage.getItem('mm-smartek-calculations-v1')??'[]';
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>50)throw Error('Gespeicherte Kalkulationen sind ungültig.');
  return rows.map(row=>({id:String(row.id),at:String(row.at),state:sanitizeState(row.state)}));
}
export function loadDraft(storage) {
  const raw=storage.getItem(DRAFT)??storage.getItem('mm-smartek-calculator-draft-v1');
  if(!raw)return null;
  const draft=JSON.parse(raw);return {id:draft.id??null,state:sanitizeState(draft.state)};
}
export function exportData(rows,now=new Date().toISOString()) {
  return JSON.stringify({format:'mm-smartek-calculator',version:VERSION,exportedAt:now,
    calculations:rows.map(row=>({...row,state:sanitizeState(row.state)}))},null,2)+'\n';
}
export function exportCsv(state,now=new Date().toISOString()) {
  const result=calculate(state);if(!result.valid)throw Error('Bitte zuerst die aktiven Kalkulationen vervollständigen.');
  const rows=[['M&M Smartek Produktkalkulation',state.name],['SKU',state.sku],['ASIN',state.asin],['Exportzeit',now],
    ['Steuerbasis','Verkauf brutto, Kosten netto; Deckungsbeitrag vor Fixkosten'],['Beispielwerte',state.demo?'Ja':'Nein'],
    ['Aktive Kanäle',result.active.map(ch=>CHANNELS[ch]).join(' / ')],[],['Ergebnis',...result.active.map(ch=>CHANNELS[ch])]];
  const metrics=[['Artikelpreis brutto / Stück','price'],['Kundenversand brutto / Stück','shippingRevenue'],['Nettoumsatz / Stück','net'],
    ['Verkaufsprovision / Stück','percentage'],['Bestellfixgebühr anteilig / Stück','orderFee'],['Werbung / Stück','ads'],['Versand und Lager / Stück','logistics'],
    ['Variable Kosten / Stück','cost'],['Deckungsbeitrag / Stück','contribution'],['Marge %','margin'],['Einkaufsrendite %','roi'],['Break-even-Werbequote %','adBreakEven'],
    ['Mindestpreis brutto','breakEvenPrice'],['Zielpreis brutto','targetPrice'],['Monatsbeitrag vor Fixkosten','monthlyContribution'],['Monatsbeitrag nach Fixkosten','monthlyAfterFixed']];
  for(const [label,key]of metrics)rows.push([label,...result.active.map(ch=>result[ch][key]==null?'nicht erreichbar / nicht definiert':Number(result[ch][key].toFixed(4)))]);
  rows.push([],['Eingaben / Annahmen','Wert']);
  const keys=[...new Set([...(state.amazonEnabled!==false?Object.keys(FIELDS):['taxRate','purchaseCost','targetMargin']),...(state.ebayEnabled?Object.keys(EBAY_FIELDS):[])])];
  for(const key of keys)rows.push([(FIELDS[key]||EBAY_FIELDS[key])[0],Number.isFinite(parseNumber(state[key]))?parseNumber(state[key]):state[key]]);
  rows.push(['eBay-Stückplanung','Eine Bestellung enthält die angegebene Zahl gleicher Artikel. Versandentgelt und Bestellkosten werden gleichmäßig verteilt.'],
    ['eBay-Gebührenbasis','Bruttowarenwert inklusive Kundenversand; eingetragene Gebühren und Kosten netto. Keine automatische Tariftabelle.'],
    ['Werbeplanung','Prozentquote vom gesamten kalkulierten Umsatz plus gegebenenfalls zusätzliches Stückbudget. Keine automatische Übernahme eines Kampagnensatzes.'],
    ['Länge cm',state.length],['Breite cm',state.width],['Höhe cm',state.height],['Gewicht g',state.weight],['Notizen',state.notes]);
  return '\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n');
}
