const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=cents=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(cents/100);
function validateErpProduct(data) {
  const p=data?.product,s=data?.source;
  if(!p||!s||s.system!=='ERP Core Pro'||p.id!==s.productId||p.productRevision!==s.productRevision||typeof p.id!=='string'||typeof p.sku!=='string'||typeof p.name!=='string'||p.unit!=='Stk'||!Number.isSafeInteger(p.salePriceCents)||p.salePriceCents<0||p.salePriceCents>100000000||typeof s.workspaceId!=='string'||!Number.isFinite(Date.parse(s.capturedAt)))throw Error('Die ERP-Antwort gehört zu keiner bestätigten Stückvariante.');
  if(p.taxRate!==null&&!['0','7','19'].includes(p.taxRate))throw Error('ERP-Steuersatz ist ungültig.');
  return data;
}
function erpPatch(data,cost=null) {
  validateErpProduct(data);const p=data.product,s=data.source;
  if(cost&&(!Number.isSafeInteger(cost.purchaseCostCents)||cost.purchaseCostCents<0||cost.purchaseCostCents>100000000||typeof cost.id!=='string'))throw Error('ERP-Einkaufspreis ist nicht bestätigt.');
  const asin=data.query?.kind==='asin'?data.query.value:data.asins?.length===1?data.asins[0]:'';
  const patch={name:p.name,sku:p.sku,asin,salePrice:String(p.salePriceCents/100),purchaseCost:cost?String(cost.purchaseCostCents/100):'',taxRate:p.taxRate??'',length:'',width:'',height:'',weight:'',demo:false,
    erpSource:{system:'ERP Core Pro',workspaceId:s.workspaceId,productId:p.id,productRevision:p.productRevision,capturedAt:s.capturedAt,salePriceCents:p.salePriceCents,purchaseCostCents:cost?.purchaseCostCents??null,supplierProductId:cost?.id??null}};
  for(const key of ['length','width','height','weight']){const value=p.dimensions?.[key];if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000)patch[key]=String(value);}
  return patch;
}
function mountErp({onLoad,onCostChange}) {
  const $=selector=>document.querySelector(selector);let csrf='',connected=false,requestSequence=0,activeData=null,costs=[];
  const endpoint='api/erp.php';
  const status=(message,error=false)=>{$('#erp-status').textContent=message;$('#erp-status').classList.toggle('negative',error);};
  function connection(value){connected=value.connected===true;$('#erp-login').hidden=connected;$('#erp-search-button').disabled=!connected;$('#erp-disconnect').hidden=!connected;$('#erp-connected-name').textContent=connected?`${value.displayName||'ERP-Benutzer'} · ${value.label||'ERP Core Pro'}`:'Mit deinem bestehenden ERP-Core-Pro-Zugang anmelden.';$('#erp-mfa').hidden=value.step!=='mfa';if(connected){$('#erp-connection').open=false;status('ERP verbunden · lesender Zugriff');}else if(value.error)status(value.error,true);else status('ERP noch nicht angemeldet');}
  async function api(action,values={}) {
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),35000);let response;
    try{response=await fetch(endpoint+(action==='status'?'?action=status':''),{method:action==='status'?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:action==='status'?{}:{'Content-Type':'application/json','X-Calculator-CSRF':csrf},body:action==='status'?undefined:JSON.stringify({action,...values}),signal:ctl.signal});}
    catch(e){throw Error(e.name==='AbortError'?'ERP-Abruf hat das Zeitlimit überschritten.':'ERP-Anbindung ist nicht erreichbar.');}finally{clearTimeout(timer);}
    if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Die ERP-Anbindung benötigt das PHP-Serverpaket auf eurem FTP-Hosting.');
    const text=await response.text();if(text.length>1000000)throw Error('ERP-Antwort überschreitet die erlaubte Größe.');let value;try{value=JSON.parse(text);}catch{throw Error('ERP-Antwort konnte nicht gelesen werden.');}
    if(value.csrf)csrf=value.csrf;
    if(!response.ok){if(value.code==='ERP_LOGIN_REQUIRED'||value.code==='ERP_SCOPE_CHANGED'){connection({connected:false});$('#erp-connection').open=true;}const error=Error(value.error||'ERP-Aufruf nicht bestätigt.');error.code=value.code;throw error;}
    return value;
  }
  $('#erp-login').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;status('ERP-Anmeldung wird geprüft …');
    try{const value=await api('login',{login:form.elements.login.value,password:form.elements.password.value});connection(value);if(value.step==='mfa'){$('#erp-mfa').hidden=false;status('Authenticator-Code aus dem ERP bestätigen.');$('#erp-code').focus();}}
    catch(e){status(e.message,true);}finally{form.elements.password.value='';button.disabled=false;}
  });
  $('#erp-mfa').addEventListener('submit',async event=>{event.preventDefault();const button=event.currentTarget.querySelector('button');button.disabled=true;try{connection(await api('mfa',{code:$('#erp-code').value}));}catch(e){status(e.message,true);}finally{$('#erp-code').value='';button.disabled=false;}});
  $('#erp-disconnect').addEventListener('click',async()=>{requestSequence++;try{connection(await api('logout'));activeData=null;$('#erp-candidates').replaceChildren();$('#erp-cost-area').hidden=true;status('ERP-Verbindung auf diesem Gerät getrennt.');}catch(e){status(e.message,true);}});
  async function load(row,sequence){
    status('ERP-Variante und Einkaufspreise werden geladen …');$('#erp-candidates').replaceChildren();$('#erp-cost-area').hidden=true;
    const data=validateErpProduct(await api('product',{productId:row.id}));data.asins=row.asins||[];let options=[],cursor='-1',scanned=0,complete=false,costWarning='';
    for(let page=0;page<500;page++){
      if(sequence!==requestSequence)return;
      let part;try{part=await api('costs',{productId:row.id,cursor});}catch(e){if(e.code==='ERP_FORBIDDEN'){costWarning='Keine Leseberechtigung für Einkaufspreise. Wareneinsatz bleibt leer.';break;}throw e;}
      if(!Array.isArray(part.options)||typeof part.complete!=='boolean')throw Error('ERP-Einkaufspreise sind unvollständig.');
      options.push(...part.options);scanned+=part.scanned||0;status(`Einkaufspreise werden geprüft · ${scanned.toLocaleString('de-DE')} Zuordnungen gelesen …`);
      if(part.complete){complete=true;break;}if(typeof part.nextCursor!=='string'||part.nextCursor===cursor)throw Error('ERP-Einkaufspreise sind nicht vollständig gelesen.');cursor=part.nextCursor;
    }
    if(sequence!==requestSequence)return;
    if(!complete&&!costWarning)throw Error('Die Einkaufspreisquelle ist zu umfangreich. Es wurde kein unvollständiger Preisvergleich übernommen.');
    const ids=new Set();for(const c of options){if(ids.has(c.id))throw Error('Doppelte Einkaufspreis-Zuordnung. Bitte erneut laden.');ids.add(c.id);erpPatch(data,c);}
    const fresh=validateErpProduct(await api('product',{productId:row.id}));
    if(sequence!==requestSequence)return;
    if(fresh.product.productRevision!==data.product.productRevision||fresh.product.salePriceCents!==data.product.salePriceCents||fresh.product.taxRate!==data.product.taxRate)throw Error('Der ERP-Artikel wurde während des Ladens geändert. Bitte erneut laden.');
    let selected=options.length===1?options[0]:null;
    if(selected){const checked=(await api('verifyCost',{productId:row.id,costId:selected.id})).option;erpPatch(data,checked);if(checked.purchaseCostCents!==selected.purchaseCostCents||checked.revision!==selected.revision)throw Error('Der Einkaufspreis wurde während des Ladens geändert. Bitte erneut laden.');selected=checked;}
    if(sequence!==requestSequence)return;activeData=data;costs=options;
    onLoad(erpPatch(data,selected));
    const warnings=[costWarning,!data.product.active?'ERP-Artikel ist inaktiv.':'',data.product.taxRate===null?'Steuersatz fehlt im ERP und muss ergänzt werden.':'',!options.length&&!costWarning?'Kein aktiver ERP-Einkaufspreis hinterlegt. Wareneinsatz bitte ergänzen.':'',options.length>1?'Mehrere Einkaufspreise: Lieferant auswählen.':''].filter(Boolean);
    $('#erp-cost-area').hidden=options.length<2;
    $('#erp-cost-select').innerHTML='<option value="">Lieferant / Einkaufspreis auswählen</option>'+options.map(c=>`<option value="${escape(c.id)}">${escape(c.supplierSku||c.id)} · Lieferant ${escape(c.supplierId)} · ${money(c.purchaseCostCents)} netto${c.minimumQty?' · ab '+escape(c.minimumQty):''}</option>`).join('');
    status(`${data.product.sku} geladen · VK ${money(data.product.salePriceCents)} brutto${selected?' · EK '+money(selected.purchaseCostCents)+' netto':''}${warnings.length?' · '+warnings.join(' '):''}`);
    $('#erp-loaded').hidden=false;$('#erp-loaded').textContent=`ERP Core Pro · Artikel ${data.product.id} · Revision ${data.product.productRevision} · ${new Date(data.source.capturedAt).toLocaleString('de-DE')} · Gebühren und Versandkosten separat prüfen.`;
  }
  $('#erp-search').addEventListener('submit',async event=>{
    event.preventDefault();const sequence=++requestSequence;activeData=null;costs=[];$('#erp-cost-area').hidden=true;$('#erp-search-button').disabled=true;$('#erp-cancel').hidden=false;status('SKU / ASIN wird im ERP gesucht …');
    try{
      const value=await api('search',{kind:$('#erp-kind').value,query:$('#erp-query').value});if(sequence!==requestSequence)return;
      if(!Array.isArray(value.matches)||value.matches.length>25)throw Error('ERP-Suchergebnis ist ungültig.');
      if(!value.matches.length){$('#erp-candidates').replaceChildren();status('Kein exakt zugeordneter ERP-Artikel gefunden. Die bisherige Kalkulation bleibt erhalten.');return;}
      if(value.matches.length===1){await load(value.matches[0],sequence);return;}
      status(`${value.matches.length} Varianten gefunden. Bitte die passende Variante auswählen.`);const list=$('#erp-candidates');list.replaceChildren();
      for(const row of value.matches){const button=document.createElement('button');button.type='button';button.className='erp-candidate';button.textContent=`${row.sku} · ${row.name} · ${money(row.salePriceCents)} brutto${row.active?'':' · inaktiv'}`;button.addEventListener('click',async()=>{const seq=++requestSequence;$('#erp-search-button').disabled=true;$('#erp-cancel').hidden=false;try{await load(row,seq);}catch(e){if(seq===requestSequence)status(e.message,true);}finally{if(seq===requestSequence){$('#erp-search-button').disabled=!connected;$('#erp-cancel').hidden=true;}}});list.append(button);}
    }catch(e){if(sequence===requestSequence)status(e.message,true);}finally{if(sequence===requestSequence){$('#erp-search-button').disabled=!connected;$('#erp-cancel').hidden=true;}}
  });
  $('#erp-cancel').addEventListener('click',()=>{requestSequence++;$('#erp-cancel').hidden=true;$('#erp-search-button').disabled=!connected;status('Laden abgebrochen. Der bisherige Kalkulationsstand bleibt erhalten.');});
  $('#erp-cost-select').addEventListener('change',async()=>{if(!activeData)return;const selected=costs.find(c=>c.id===$('#erp-cost-select').value)||null,data=activeData,seq=requestSequence;$('#erp-cost-select').disabled=true;try{const current=selected?(await api('verifyCost',{productId:data.product.id,costId:selected.id})).option:null;if(seq!==requestSequence||data!==activeData)return;onCostChange(erpPatch(data,current));status(current?'ERP-Einkaufspreis übernommen: '+money(current.purchaseCostCents)+' netto.':'Einkaufspreis nicht ausgewählt. Wareneinsatz bleibt leer.');}catch(e){status(e.message,true);}finally{$('#erp-cost-select').disabled=false;}});
  void api('status').then(connection).catch(e=>{connection({connected:false});status(e.message,true);});
}

export { mountErp };
