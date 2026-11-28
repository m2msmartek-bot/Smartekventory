import {FIELDS,EBAY_FIELDS,CHANNELS,example,emptyState,parseNumber,calculate,scenario,sanitizeState,parseImport} from './core.mjs?v=20261127-2';
import {mountErp} from './erp.mjs?v=20261127-2';
import {STORAGE,DRAFT,loadSaved,loadDraft,exportData,exportCsv} from './exports.mjs?v=20261127-2';
const $=s=>document.querySelector(s);
const money=n=>n==null||!Number.isFinite(n)?'—':new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(Math.abs(n)<.000001?0:n);
const percent=n=>n==null||!Number.isFinite(n)?'—':new Intl.NumberFormat('de-DE',{maximumFractionDigits:1,minimumFractionDigits:1}).format(n)+' %';
const number=n=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(n);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=example(),saved=[],currentId=null,storageWorks=true,toastTimer,result;
function field(key,label,unit='€',help='',featured=false) {
  return `<div class="field${featured?' featured':''}"><label for="${key}">${label}</label><div class="input-wrap"><input id="${key}" name="${key}" type="text" inputmode="${['units','ebayUnits','ebayItemsPerOrder'].includes(key)?'numeric':'decimal'}" autocomplete="off" maxlength="40" aria-describedby="${key}-error${help?' '+key+'-help':''}"><span class="unit">${unit}</span></div>${help?`<p class="help" id="${key}-help">${help}</p>`:''}<p class="field-error" id="${key}-error" hidden></p></div>`;
}
$('#shared-fields').innerHTML=field('purchaseCost','Wareneinsatz je Stück netto')+field('taxRate','Umsatzsteuer auf Verkauf','%');
$('#base-fields').innerHTML=field('salePrice','Amazon-Verkaufspreis inkl. USt.','€','',true)+field('shippingRevenue','Amazon-Kundenversand je Stück inkl. USt.');
$('#fee-fields').innerHTML=field('referralRate','Amazon-Verkaufsgebühr','%','Vom Bruttobetrag inkl. Kundenversand.')+field('minimumFee','Amazon-Mindestverkaufsgebühr netto')+field('adRate','Amazon-Werbequote vom Bruttoumsatz','%');
$('#extra-fields').innerHTML=field('sellingFee','Weitere Amazon-Verkaufsgebühr je Stück netto')+field('returnRate','Amazon-Retourenquote','%')+field('returnCost','Zusatzkosten je Amazon-Retoure netto')+field('otherCost','Sonstige Amazon-Kosten je Stück netto');
$('#fba-fields').innerHTML=field('fbaFee','Versandgebühr inkl. Zuschläge')+field('fbaInbound','Anlieferung je Stück')+field('fbaPrep','Vorbereitung / Etikettierung')+field('fbaStorage','Lager je Stück / Monat')+field('storageMonths','Ø Lagerdauer','Mon.');
$('#fbm-fields').innerHTML=field('fbmShipping','Porto / Versanddienstleister')+field('fbmPackaging','Verpackung')+field('fbmHandling','Kommissionierung / Handling')+field('fbmStorage','Lagerkosten je Stück');
$('#ebay-fee-fields').innerHTML=field('ebaySalePrice',EBAY_FIELDS.ebaySalePrice[0],'€','Eigener eBay-Preis; wird nicht aus Amazon übernommen.',true)
  +field('ebayItemsPerOrder',EBAY_FIELDS.ebayItemsPerOrder[0],'Stk.','Stückplanung für gleiche Artikel. Gemischte Warenkörbe separat zuordnen.')
  +field('ebayShippingRevenue',EBAY_FIELDS.ebayShippingRevenue[0])
  +field('ebayReferralRate',EBAY_FIELDS.ebayReferralRate[0],'%','Vom Bestellwert brutto inkl. Kundenversand. Gebührensatz als Nettokosten erfassen.')
  +field('ebayOrderFee',EBAY_FIELDS.ebayOrderFee[0],'€','Gilt einmal je Bestellung; im Stückergebnis durch die Artikelzahl geteilt.')
  +field('ebayAdRate',EBAY_FIELDS.ebayAdRate[0],'%','Planungsquote über alle Verkäufe. Kein automatisch übernommener Anzeigen-Basis-Satz.')
  +field('ebayAdCost',EBAY_FIELDS.ebayAdCost[0],'€','Zusätzlich zur Quote, etwa für ein verteiltes CPC-Budget. Doppelzählung vermeiden.');
$('#ebay-tier-fields').innerHTML=field('ebayThreshold',EBAY_FIELDS.ebayThreshold[0],'€','0 = keine Staffelung. Bezug: ganze Bestellung mit gleichen Artikeln.')+field('ebayUpperRate',EBAY_FIELDS.ebayUpperRate[0],'%','Nur bei einer Staffelgrenze größer 0 erforderlich.');
$('#ebay-cost-fields').innerHTML=['ebayShipping','ebayPackaging','ebayHandling','ebayStorage','ebayReturnRate','ebayReturnCost','ebayOtherCost'].map(key=>field(key,EBAY_FIELDS[key][0],key==='ebayReturnRate'?'%':'€')).join('');
$('#planning-fields').innerHTML=field('units','Amazon-Absatz je Monat','Stk.')+field('fixedCosts','Zugeordnete Amazon-Fixkosten / Monat netto');
$('#ebay-planning-fields').innerHTML=field('ebayUnits',EBAY_FIELDS.ebayUnits[0],'Stk.')+field('ebayFixedCosts',EBAY_FIELDS.ebayFixedCosts[0]);
$('#target-field').innerHTML=field('targetMargin','Gewünschte Marge','%');
$('#dimension-fields').innerHTML=field('length','Länge','cm')+field('width','Breite','cm')+field('height','Höhe','cm')+field('weight','Gewicht','g');
// Icons use the same simple line treatment as the dashboard.
document.querySelectorAll('[data-icon]').forEach(el=>{el.textContent='';el.setAttribute('aria-hidden','true');});
function notify(message,error=false){clearTimeout(toastTimer);const el=$('#toast');el.textContent=message;el.classList.toggle('error',error);el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,6000);}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{storageWorks=false;notify('Speichern im Browser nicht möglich. Bitte JSON exportieren.',true);return false;}}
try{saved=loadSaved(localStorage);}catch{notify('Gespeicherte Daten sind nicht lesbar. Sie wurden nicht überschrieben. Bitte vorhandene JSON-Sicherung prüfen.',true);storageWorks=false;}
try{const draft=loadDraft(localStorage);if(draft){state=draft.state;currentId=saved.some(row=>row.id===draft.id)?draft.id:null;}}catch{/* Leave the invalid draft untouched and retain the safe initial example. */}
function fill(){for(const el of $('#calculator-form').elements)if(el.name)el.value=state[el.name]??'';$('#amazon-enabled').checked=state.amazonEnabled!==false;$('#ebay-enabled').checked=state.ebayEnabled===true;$('#price-offset').value='0';render();}
function read(){for(const el of $('#calculator-form').elements)if(el.name)state[el.name]=el.value;}
function reset(next,id=null){state=next;currentId=id;$('#save-status').textContent=id?'Gespeicherte Kalkulation geöffnet':'Noch nicht gespeichert';fill();if(result.valid)store(DRAFT,{state,id:currentId});}
function setMetric(selector,text,value){const el=$(selector);el.textContent=text;el.classList.toggle('negative',value!=null&&value<0);el.classList.toggle('positive',value!=null&&value>=0);}
function render(){
  result=calculate(state);const {valid,errors,active}=result;
  document.querySelectorAll('[data-amazon]').forEach(el=>el.hidden=state.amazonEnabled===false);
  document.querySelectorAll('[data-ebay]').forEach(el=>el.hidden=state.ebayEnabled!==true);
  for(const key of [...Object.keys(FIELDS),...Object.keys(EBAY_FIELDS),'length','width','height','weight']) {
    const input=$('#'+key),error=$('#'+key+'-error');input.setAttribute('aria-invalid',errors[key]?'true':'false');error.hidden=!errors[key];error.textContent=errors[key]||'';
  }
  $('#validation').hidden=valid;
  $('#validation').textContent=valid?'':errors.channels||`Bitte ${Object.keys(errors).length} markierte Eingaben ergänzen. Vollständige Alternativen bleiben sichtbar; Speichern und Export benötigen alle ausgewählten Kanäle.`;
  $('#save').disabled=!valid||!storageWorks;$('#export').disabled=!valid;$('#csv').disabled=!valid;$('#apply-price').disabled=!valid;
  const notice=$('#data-notice');notice.classList.toggle('custom',!state.demo);
  notice.querySelector('strong').textContent=state.demo?'Beispielkalkulation · keine Tariftabelle':state.erpSource?'Artikel aus ERP Core Pro':'Eigene Kalkulation · manuelle Werte';
  notice.querySelector(':scope > div > span').textContent=state.demo?'Frei gewählte Werte für Amazon und eBay. Gebühren und Kosten vor Verwendung ersetzen.':state.erpSource?`ERP-Revision ${state.erpSource.productRevision} · Gebühren, eBay-Preis und Versandkosten separat prüfen.`:'Eigene Kanalpreise und Gebühren prüfen. Fehlende Kosten bleiben offen.';
  for(const ch of Object.keys(CHANNELS)) {
    const r=result[ch];setMetric('#'+ch+'-contribution',money(r?.contribution),r?.contribution);
    $('#'+ch+'-margin').textContent=percent(r?.margin);$('#'+ch+'-logistics').textContent=money(r?.logistics);
    $('#'+ch+'-winner').hidden=!valid||result.winner!==ch;
  }
  const note=$('#comparison-note');note.classList.toggle('neutral',!valid||!result.winner||result.winner==='equal');
  note.textContent=!valid?'Für den vollständigen Vergleich die markierten Kosten ergänzen.':active.length===1?'Stückplanung für '+CHANNELS[active[0]]+'.':result.winner==='equal'?'Die besten Alternativen liegen beim Stückdeckungsbeitrag gleichauf.':`${CHANNELS[result.winner]} hat mit ${money(result[result.winner].contribution)} den höchsten Stückdeckungsbeitrag. Unterschiedliche Kanalpreise sind berücksichtigt.`;
  $('#breakdown-head').innerHTML='<th scope="col">Je verkauftem Stück</th>'+active.map(ch=>`<th scope="col">${CHANNELS[ch]}</th>`).join('');
  const rows=[['Artikelpreis inkl. USt.','price'],['Kundenversand anteilig inkl. USt.','shippingRevenue'],['Enthaltene Umsatzsteuer',r=>-r.tax],['Nettoumsatz','net','subtotal'],['Wareneinsatz',r=>-r.purchase],['Variable / Mindest-Verkaufsprovision',r=>-r.percentage],['Bestellfixgebühr anteilig',r=>-r.orderFee],['Weitere Verkaufsgebühr',r=>-r.sellingFee],['Versand, Vorbereitung & Lager',r=>-r.logistics],['Werbung',r=>-r.ads],['Retourenreserve',r=>-r.returns],['Sonstige Stückkosten',r=>-r.other],['Deckungsbeitrag','contribution','total'],['Marge vom Nettoumsatz','margin','subrow','%'],['Einkaufsrendite','roi','subrow','%'],['Break-even-Werbequote','adBreakEven','subrow','%']];
  $('#breakdown-body').innerHTML=rows.map(([label,key,cl='',format])=>`<tr class="${cl}"><td>${label}</td>${active.map(ch=>{const r=result[ch],n=r?(typeof key==='function'?key(r):r[key]):null;return `<td class="${cl==='total'&&n<0?'negative':''}">${format==='%'?percent(n):money(n)}</td>`;}).join('')}</tr>`).join('');
  $('#monthly-results').innerHTML=active.map(ch=>{const r=result[ch];return `<div class="monthly-card"><span>${CHANNELS[ch]}</span><strong class="${r?.monthlyAfterFixed<0?'negative':'positive'}">${money(r?.monthlyAfterFixed)}</strong><small>Monatsbeitrag nach Fixkosten</small><dl><dt>Nettoumsatz</dt><dd>${money(r?.monthlyRevenue)}</dd><dt>Vor Fixkosten</dt><dd>${money(r?.monthlyContribution)}</dd><dt>Fixkosten</dt><dd>${money(r?.fixedCosts)}</dd></dl></div>`;}).join('');
  $('#price-results').innerHTML=active.map(ch=>{const r=result[ch];return `<div class="price-result"><h3>${CHANNELS[ch]}</h3><dl><dt>Mindestpreis<small>Artikel brutto · 0 % Marge</small></dt><dd>${r&&r.breakEvenPrice===null?'Nicht erreichbar':money(r?.breakEvenPrice)}</dd><dt>Zielverkaufspreis<small>Artikel brutto · ${percent(parseNumber(state.targetMargin))} Marge</small></dt><dd>${r&&r.targetPrice===null?'Nicht erreichbar':money(r?.targetPrice)}</dd></dl></div>`;}).join('');
  const dims=['length','width','height'].map(key=>parseNumber(state[key]));$('#volume-hint').textContent=dims.every(n=>Number.isFinite(n)&&n>0)?`Volumen: ${number(dims.reduce((a,b)=>a*b,1)/1000)} Liter. Dokumentation; keine automatische Versandgebühr.`:'Maße dienen der Dokumentation; sie bestimmen keine automatische Versandgebühr.';
  renderSimulation();renderChart();$('#saved-count').textContent=saved.length;
}
function renderSimulation(){
  const offset=Number($('#price-offset').value);$('#offset-label').textContent=(offset>0?'+':'')+offset+' %';
  if(!result.valid){$('#simulation').textContent='Bitte zuerst gültige Kosten für die ausgewählten Kanäle eingeben.';return;}
  const simulated=scenario(state,offset);
  $('#simulation').innerHTML=simulated.active.map(ch=>`${CHANNELS[ch]} bei <strong>${money(simulated[ch].price)}</strong>: <strong>${money(simulated[ch].contribution)}</strong> je Stück.`).join('<br>');
}
function renderChart(){
  if(!result.valid){$('#price-chart').replaceChildren();return;}
  const points=Array.from({length:13},(_,i)=>scenario(state,-30+i*5));
  const amounts=points.flatMap(r=>r.active.map(ch=>r[ch].contribution));let min=Math.min(0,...amounts),max=Math.max(1,...amounts);const pad=(max-min)*.1;min-=pad;max+=pad;
  const x=i=>48+i/12*472,y=n=>145-(n-min)/(max-min)*115,colors={fba:'var(--accent)',fbm:'var(--acc)',ebay:'var(--grn)'};
  const lines=result.active.map(ch=>`<polyline points="${points.map((p,j)=>x(j)+','+y(p[ch].contribution)).join(' ')}" fill="none" stroke="${colors[ch]}" stroke-width="2.5"/>`).join('');
  $('#price-chart').innerHTML=`<svg viewBox="0 0 550 185" role="img" aria-label="Stückdeckungsbeitrag bei minus 30 bis plus 30 Prozent des jeweiligen Kanalpreises"><line x1="48" y1="${y(0)}" x2="520" y2="${y(0)}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="3" y="${y(0)+4}">0 €</text>${lines}<text x="48" y="172">−30 %</text><text x="284" y="172" text-anchor="middle">Kanalpreis</text><text x="520" y="172" text-anchor="end">+30 %</text></svg><p class="chart-legend">${result.active.map(ch=>`<span style="color:${colors[ch]}">● ${CHANNELS[ch]}</span>`).join(' · ')}</p>`;
}
$('#calculator-form').addEventListener('input',event=>{if(!event.target.name)return;read();state.demo=false;if(['name','sku','asin'].includes(event.target.name))delete state.erpSource;$('#save-status').textContent='Ungespeicherte Änderungen';render();if(result.valid)store(DRAFT,{state,id:currentId});});
for(const [id,key]of [['amazon-enabled','amazonEnabled'],['ebay-enabled','ebayEnabled']])$('#'+id).addEventListener('change',event=>{state[key]=event.target.checked;$('#save-status').textContent='Ungespeicherte Änderungen';render();if(result.valid)store(DRAFT,{state,id:currentId});});
$('#calculator-form').addEventListener('submit',event=>{
  event.preventDefault();read();if(!calculate(state).valid){render();notify('Bitte die markierten Eingaben prüfen.',true);return;}
  if(!storageWorks){notify('Browser-Speicher nicht verfügbar. Bitte JSON exportieren.',true);return;}
  if(!currentId&&saved.length>=50){notify('Maximal 50 Kalkulationen. Bitte zuerst exportieren oder Einträge löschen.',true);return;}
  const row={id:currentId||crypto.randomUUID(),at:new Date().toISOString(),state:sanitizeState(state)},next=[row,...saved.filter(x=>x.id!==row.id)];
  if(!store(STORAGE,next))return;saved=next;currentId=row.id;store(DRAFT,{state,id:currentId});$('#save-status').textContent='Im Browser gespeichert';$('#saved-count').textContent=saved.length;notify('Kalkulation im Browser gespeichert.');
});
$('#new').addEventListener('click',()=>{reset(emptyState());$('#purchaseCost').focus();});
$('#example').addEventListener('click',()=>{reset(example());notify('Frei gewählte Beispielwerte geladen.');});
$('#price-offset').addEventListener('input',renderSimulation);
$('#apply-price').addEventListener('click',()=>{if(!result.valid)return;const factor=1+Number($('#price-offset').value)/100;for(const key of [...(state.amazonEnabled!==false?['salePrice']:[]),...(state.ebayEnabled?['ebaySalePrice']:[])])state[key]=String(Math.round(parseNumber(state[key])*factor*100)/100);state.demo=false;fill();$('#save-status').textContent='Ungespeicherte Änderungen';store(DRAFT,{state,id:currentId});notify('Kanalpreise übernommen.');});
function download(name,type,text){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function filename(){return (state.sku||state.name||'produkt').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,80);}
$('#export').addEventListener('click',()=>{if(result.valid)download(`Kalkulation-${filename()}.json`,'application/json',exportData([{state}]));});
$('#export-all').addEventListener('click',()=>{if(!saved.length){notify('Noch keine Kalkulationen gespeichert.');return;}download('M-M-Smartek-Kalkulationen.json','application/json',exportData(saved));});
$('#csv').addEventListener('click',()=>{if(result.valid)download(`Kalkulation-${filename()}.csv`,'text/csv;charset=utf-8',exportCsv(state));});
function renderSaved(){
  const q=$('#saved-search').value.toLocaleLowerCase('de'),rows=saved.filter(row=>[row.state.name,row.state.sku,row.state.asin].some(x=>x.toLocaleLowerCase('de').includes(q)));$('#export-all').disabled=!saved.length;
  if(!rows.length){$('#saved-list').innerHTML=`<div class="empty"><strong>${saved.length?'Keine passenden Kalkulationen':'Deine erste Kalkulation wartet.'}</strong>${saved.length?'Probiere einen anderen Suchbegriff.':'Speichere einen Vergleich im Kalkulator oder importiere eine JSON-Datei.'}</div>`;return;}
  $('#saved-list').innerHTML=rows.map(row=>{const r=calculate(row.state);return `<article class="saved-row"><div><h2>${escape(row.state.name||'Unbenannt')}</h2><p>${escape(row.state.sku||'Ohne SKU')} · ${escape(new Date(row.at).toLocaleString('de-DE',{timeZone:'Europe/Berlin',dateStyle:'short',timeStyle:'short'}))}${row.state.demo?' · Beispiel':''}</p><div class="saved-metrics">${r.active.map(ch=>`<span>${CHANNELS[ch]}<strong class="${r[ch].contribution<0?'negative':''}">${money(r[ch].contribution)}</strong></span>`).join('')}</div></div><div class="button-group"><button data-open="${escape(row.id)}">Öffnen</button><button data-copy="${escape(row.id)}">Kopie</button><button class="delete" data-delete="${escape(row.id)}" aria-label="${escape(row.state.name)} löschen">Löschen</button></div></article>`;}).join('');
}
$('#saved-search').addEventListener('input',renderSaved);
$('#saved-list').addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;const id=button.dataset.open||button.dataset.copy||button.dataset.delete,row=saved.find(x=>x.id===id);if(!row)return;
  if(button.dataset.delete){const next=saved.filter(x=>x.id!==id);if(!store(STORAGE,next))return;saved=next;if(currentId===id){currentId=null;store(DRAFT,{state,id:null});}$('#saved-count').textContent=saved.length;renderSaved();notify('Gespeicherter Eintrag gelöscht.');return;}
  reset({...row.state,...(button.dataset.copy?{name:row.state.name+' · Kopie'}:{})},button.dataset.copy?null:row.id);location.hash='calculator';
});
$('#import').addEventListener('click',()=>$('#import-file').click());
$('#import-file').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>1000000)throw Error('Datei ist zu groß (maximal 1 MB).');const states=parseImport(await file.text());if(saved.length+states.length>50)throw Error('Mit dem Import würden mehr als 50 Einträge gespeichert.');const now=new Date().toISOString(),next=[...states.map(s=>({id:crypto.randomUUID(),at:now,state:s})),...saved];if(!storageWorks||!store(STORAGE,next))throw Error('Browser-Speicher ist gesperrt. Vorhandene Sicherung zuerst prüfen.');saved=next;$('#saved-count').textContent=saved.length;renderSaved();notify(`${states.length} Kalkulationen importiert.`);}catch(error){notify('Import fehlgeschlagen: '+error.message,true);}finally{event.target.value='';}});
function route(){const id=['calculator','saved','method'].includes(location.hash.slice(1))?location.hash.slice(1):'calculator';document.querySelectorAll('.view').forEach(el=>el.hidden=el.id!==id);document.querySelectorAll('nav a').forEach(el=>{const active=el.dataset.view===id;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});if(id==='saved')renderSaved();}
window.addEventListener('hashchange',route);fill();route();
mountErp({
  onLoad(patch){const base=state.demo?{...emptyState(),amazonEnabled:state.amazonEnabled,ebayEnabled:state.ebayEnabled}:state;reset({...base,...patch});$('#save-status').textContent='ERP-Artikel geladen · noch nicht gespeichert';},
  onCostChange(patch){if(state.erpSource?.productId!==patch.erpSource.productId||state.erpSource?.workspaceId!==patch.erpSource.workspaceId)throw Error('Diese Lieferantenauswahl gehört nicht zur aktuellen Kalkulation. Bitte den ERP-Artikel erneut laden.');state.purchaseCost=patch.purchaseCost;state.erpSource=patch.erpSource;fill();$('#save-status').textContent='ERP-Einkaufspreis übernommen · noch nicht gespeichert';if(result.valid)store(DRAFT,{state,id:currentId});},
});
