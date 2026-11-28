'use strict';
const $ = id => document.getElementById(id);
const form = $('edit-form');
const csrf = document.querySelector('meta[name="csrf"]').content;
let kind = 'article', page = 0, current = null, dirty = false, pending = null, sequence = 0;
const money = cents => (cents / 100).toFixed(2).replace('.', ',');
function message(text) { $('message').textContent = text; }
async function api(params, body) {
  const response = await fetch('api.php' + (params ? '?' + new URLSearchParams(params) : ''), body ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)} : {});
  let data;
  try { data = await response.json(); } catch { throw new Error(response.status === 401 ? 'Sitzung abgelaufen. Bitte erneut anmelden. Eingaben bleiben hier erhalten.' : 'Serverantwort nicht lesbar. Eingaben bleiben erhalten.'); }
  if (!response.ok) { const error = new Error(data.error || 'Anfrage fehlgeschlagen.'); error.status = response.status; throw error; }
  return data;
}
function node(tag, text) { const element = document.createElement(tag); element.textContent = text; return element; }
async function load() {
  const request = ++sequence;
  try {
    const data = await api({kind,page,q:$('search').value,folder:kind==='article' ? $('folders').value : ''});
    if (request !== sequence) return;
    $('rows').replaceChildren();
    for (const row of data.rows) {
      const tr = document.createElement('tr');
      for (const value of [row.sku||'–',row.title,kind==='article'?money(row.price_cents)+' €':'–',kind==='article'?row.quantity:'–',row.status||'–',row.folder||'–']) tr.append(node('td',value));
      const td = document.createElement('td'), button = node('button','Bearbeiten'); button.type='button'; button.addEventListener('click',()=>edit(row.id)); td.append(button); tr.append(td); $('rows').append(tr);
    }
    if (!data.rows.length) { const td=node('td','Keine Einträge vorhanden. Mit „Neu anlegen“ beginnen.'); td.colSpan=7; const tr=document.createElement('tr'); tr.append(td); $('rows').append(tr); }
    $('count').textContent = `${data.total} ${kind==='article'?'Artikel':'Vorlagen'} · Seite ${page+1}`;
    $('previous').disabled=page===0; $('next').disabled=(page+1)*50>=data.total;
    const selected=$('folders').value; $('folders').replaceChildren(new Option('Alle Ordner','')); $('folder-options').replaceChildren();
    for (const folder of data.folders) if(folder.folder) { $('folders').append(new Option(`${folder.folder} (${folder.count})`,folder.folder)); $('folder-options').append(new Option(folder.folder,folder.folder)); }
    $('folders').value=selected; $('folders').disabled=kind!=='article'; message('');
  } catch(error) { message(error.message); }
}
function addVariant(data={sku:'',name:'',price_cents:0,quantity:0}) {
  const tr=document.createElement('tr');
  for (const [key,value] of Object.entries({sku:data.sku,name:data.name,price:money(data.price_cents),quantity:data.quantity})) {
    const input=document.createElement('input'); input.dataset.field=key; input.value=value; input.setAttribute('aria-label','Variante '+key);
    if(key==='quantity') {input.type='number';input.min='0';input.step='1';} else input.type='text';
    const td=document.createElement('td'); td.append(input); tr.append(td);
  }
  const remove=node('button','Entfernen'); remove.type='button'; remove.addEventListener('click',()=>{tr.remove();dirty=true;});
  const td=document.createElement('td');td.append(remove);tr.append(td);$('variants').append(tr);
}
async function edit(id=0) {
  try {
    const item=id ? await api({id}) : {id:0,revision:0,kind,title:'',sku:'',price_cents:0,quantity:0,folder:'',status:'Entwurf',template_id:0,description:'',variants:[],html:'<!doctype html><html lang="de"><meta charset="utf-8"><style>body{font:16px/1.6 Arial;margin:32px;color:#172b38}h1{color:#006ea3}</style><h1>{{title}}</h1>{{description}}<p>{{price}}</p><small>{{sku}}</small></html>'};
    if (kind==='article') {
      const select=form.elements.template_id; select.replaceChildren(new Option('Standarddarstellung','0'));
      let templatePage=0, loaded=0, total;
      do {const data=await api({kind:'template',page:templatePage++});for(const t of data.rows)select.append(new Option(t.title,t.id));loaded+=data.rows.length;total=data.total;} while(loaded<total && templatePage<200);
      if(item.template_id && !Array.from(select.options).some(o=>o.value===String(item.template_id))) select.append(new Option('Zugeordnete Vorlage #'+item.template_id,item.template_id));
    }
    current=item;pending=null;dirty=false;
    for(const key of ['title','sku','quantity','folder','status','template_id']) form.elements[key].value=item[key]??'';
    form.elements.price.value=money(item.price_cents||0); form.elements.html.value=kind==='template'?item.html:item.description;
    $('variants').replaceChildren();for(const variant of item.variants||[])addVariant(variant);
    document.querySelectorAll('.article-field').forEach(el=>el.hidden=kind!=='article');
    $('html-label').textContent=kind==='template'?'HTML-Vorlage':'Beschreibung (HTML)'; $('placeholders').hidden=kind!=='template';
    $('editor-title').textContent=kind==='article'?'Artikel bearbeiten':'Vorlage bearbeiten';$('save-state').textContent=id?'Gespeichert · Revision '+item.revision:'Neuer Entwurf';
    $('list-view').hidden=true;$('editor').hidden=false;message('');form.elements.title.focus();
    document.dispatchEvent(new CustomEvent('article-editor-record',{detail:{id:item.id,kind:item.kind}}));
    if(id)preview(false);
  } catch(error) {message(error.message);}
}
function payload() {
  const result={kind:current.kind,id:current.id,revision:current.revision,title:form.elements.title.value};
  if(current.kind==='template')result.html=form.elements.html.value;
  else {
    for(const key of ['sku','price','quantity','folder','status','template_id'])result[key]=form.elements[key].value;
    result.description=form.elements.html.value;
    result.variants=Array.from($('variants').rows,tr=>Object.fromEntries(Array.from(tr.querySelectorAll('input'),i=>[i.dataset.field,i.value])));
  }
  return result;
}
function preview(browser) {
  const target=$('preview-form');target.elements.record.value=JSON.stringify(payload());
  target.target=browser?'_blank':'article-preview';target.submit();
}
form.addEventListener('input',event=>{if(event.target.closest('#article-media'))return;dirty=true;$('save-state').textContent='Ungespeicherte Änderungen';});
form.addEventListener('change',event=>{if(!event.target.closest('#article-media'))dirty=true;});
form.addEventListener('submit',async event=>{
  event.preventDefault();if($('save').disabled)return;
  const data=payload(); const signature=JSON.stringify(data);
  if(pending && pending.signature!==signature) { message('Der letzte Speicherausgang ist unklar. Bitte zuerst dieselben Eingaben erneut senden oder den gespeicherten Stand in einer zweiten Ansicht prüfen.');return; }
  if(!pending)pending={signature,body:{...data,csrf,request_id:crypto.randomUUID()}};
  $('save').disabled=true;
  try {const saved=await api(null,pending.body);current.id=saved.id;current.revision=saved.revision;pending=null;dirty=JSON.stringify(payload())!==JSON.stringify({...data,id:saved.id,revision:saved.revision});$('save-state').textContent=dirty?'Gespeichert; neuere Eingaben noch offen':'Gespeichert · Revision '+saved.revision;message('');}
  catch(error){if([409,422,403].includes(error.status))pending=null;message(error.message);}
  finally{$('save').disabled=false;if(current)document.dispatchEvent(new CustomEvent('article-editor-record',{detail:{id:current.id,kind:current.kind}}));}
});
$('close').addEventListener('click',()=>{if((dirty||pending)&&!confirm('Ungespeicherte Eingaben verwerfen? Bei unklarem Speicherausgang vorher den gespeicherten Stand prüfen.'))return;dirty=false;pending=null;current=null;$('editor').hidden=true;$('list-view').hidden=false;load();});
for(const [id,value] of [['articles','article'],['templates','template']])$(id).addEventListener('click',()=>{kind=value;page=0;$('articles').classList.toggle('primary',kind==='article');$('templates').classList.toggle('primary',kind==='template');load();});
$('new').addEventListener('click',()=>edit());$('preview').addEventListener('click',()=>preview(false));$('browser-preview').addEventListener('click',()=>preview(true));
$('add-variant').addEventListener('click',()=>{addVariant();dirty=true;});
let timer;$('search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{page=0;load();},250);});
$('folders').addEventListener('change',()=>{page=0;load();});$('previous').addEventListener('click',()=>{page--;load();});$('next').addEventListener('click',()=>{page++;load();});
window.addEventListener('beforeunload',event=>{if(dirty||pending){event.preventDefault();event.returnValue='';}});
document.addEventListener('articles-imported',()=>{page=0;load();});
load();
