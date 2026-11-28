'use strict';
(() => {
  const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
  const toolbar=document.querySelector('.toolbar'),panel=make('section','');panel.hidden=true;panel.id='csv-import';
  const toggle=make('button','CSV-Import');toggle.type='button';toggle.setAttribute('aria-expanded','false');toolbar.append(toggle);toolbar.after(panel);
  panel.append(make('h2','Neue Artikel aus CSV importieren'),make('p','UTF-8, maximal 2 MB und 500 Artikel. Vorhandene SKUs werden abgewiesen. Varianten und weitere nicht zugeordnete Spalten werden nicht importiert. Vor der Übernahme wird eine Sicherung erstellt.'));
  const controls=make('div','');controls.className='toolbar';
  const fileLabel=make('label','CSV-Datei'),file=document.createElement('input');file.type='file';file.accept='.csv,text/csv';fileLabel.append(file);
  const delimiterLabel=make('label','Trennzeichen'),delimiter=document.createElement('select');
  for(const [value,text]of [[';','Semikolon'],[',','Komma'],['\t','Tabulator']])delimiter.append(new Option(text,value));delimiterLabel.append(delimiter);
  const read=make('button','Spalten lesen'),preview=make('button','Import prüfen'),commit=make('button','Geprüfte Artikel übernehmen');
  for(const button of [read,preview,commit])button.type='button';preview.disabled=true;commit.disabled=true;
  controls.append(fileLabel,delimiterLabel,read,preview,commit);panel.append(controls);
  const mappingBox=make('div','');mappingBox.className='fields';const notice=make('p','');notice.setAttribute('role','status');
  const sample=make('div','');sample.className='table-scroll';panel.append(mappingBox,notice,sample);
  const aliases={sku:['sku','artikelnummer'],title:['title','titel'],price:['price','preis'],quantity:['quantity','bestand','menge'],folder:['folder','ordner'],description:['description','beschreibung']};
  const labels={sku:'SKU *',title:'Titel *',price:'Preis EUR *',quantity:'Bestand *',folder:'Ordner',description:'Beschreibung (HTML)'};
  const storage='smartekventory-csv-pending-v1';let csv='',selection={},checked=null,pending=null,busy=false;
  function persist(body){try{sessionStorage.setItem(storage,JSON.stringify(body));}catch{throw new Error('Speichervorgang kann nicht abgesichert werden. Browser-Sitzungsspeicher freigeben.');}}
  function clearPending(){pending=null;sessionStorage.removeItem(storage);}
  function locked(){for(const e of [file,delimiter,read,...Object.values(selection)])e.disabled=busy||!!pending;preview.disabled=busy||!!pending||!csv;commit.disabled=busy||(!pending&&!checked);}
  async function request(body){
    const response=await fetch('import-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,csrf:document.querySelector('meta[name="csrf"]').content})});
    let data;try{data=await response.json();}catch{throw new Error('Serverantwort unklar. Eine bereits gesendete Übernahme unverändert wiederholen.');}
    if(!response.ok){const error=new Error(data.error||'Importanfrage fehlgeschlagen.');error.status=response.status;throw error;}return data;
  }
  toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));});
  function invalidate(){csv='';checked=null;preview.disabled=true;commit.disabled=true;mappingBox.replaceChildren();sample.replaceChildren();notice.textContent='Datei und Spalten erneut prüfen.';}
  file.addEventListener('change',invalidate);delimiter.addEventListener('change',invalidate);
  read.addEventListener('click',async()=>{
    if(busy||pending)return;busy=true;locked();checked=null;csv='';sample.replaceChildren();
    try{
      const picked=file.files[0];if(!picked)throw new Error('Bitte eine CSV-Datei auswählen.');if(picked.size>2000000)throw new Error('Datei überschreitet 2 MB.');
      csv=new TextDecoder('utf-8',{fatal:true}).decode(await picked.arrayBuffer());
      const data=await request({action:'columns',csv,delimiter:delimiter.value});selection={};mappingBox.replaceChildren();
      for(const field of Object.keys(labels)){
        const label=make('label',labels[field]),select=document.createElement('select');select.dataset.field=field;select.append(new Option('Nicht übernehmen',''));
        for(const name of data.headers)select.append(new Option(name,name));
        select.value=data.headers.find(name=>aliases[field].includes(name.toLowerCase()))||'';
        select.addEventListener('change',()=>{checked=null;sample.replaceChildren();locked();notice.textContent='Zuordnung geändert. Erneut prüfen.';});label.append(select);selection[field]=select;mappingBox.append(label);
      }
      notice.textContent=`${data.count} Artikelzeilen erkannt. Spalten zuordnen und prüfen. Nicht zugeordnete Spalten werden ausgelassen.`;
    }catch(error){csv='';notice.textContent=error.message;}finally{busy=false;locked();}
  });
  preview.addEventListener('click',async()=>{
    if(busy||pending)return;busy=true;locked();checked=null;
    const mapping=Object.fromEntries(Object.entries(selection).filter(([,e])=>e.value).map(([key,e])=>[key,e.value]));
    try{
      const body={csv,delimiter:delimiter.value,mapping};const result=await request({action:'preview',...body});checked={...body,proof:result.proof,expires:result.expires,action:'commit'};
      sample.replaceChildren();const table=make('table',''),head=make('tr','');for(const label of ['SKU','Titel','Preis','Bestand','Ordner'])head.append(make('th',label));table.append(head);
      for(const row of result.sample){const tr=make('tr','');for(const value of [row.sku,row.title,(row.price_cents/100).toFixed(2).replace('.',',')+' EUR',row.quantity,row.folder])tr.append(make('td',value));table.append(tr);}sample.append(table);
      notice.textContent=`${result.count} neue Artikel geprüft. Vorschau zeigt höchstens 20 Zeilen. Übernahme erfolgt nur nach Bestätigung.`;
    }catch(error){notice.textContent=error.message;}finally{busy=false;locked();}
  });
  commit.addEventListener('click',async()=>{
    if(busy||(!pending&&!checked))return;
    if(!pending&&!confirm('Geprüfte Artikel als neue Entwürfe übernehmen? Nicht zugeordnete Spalten und Varianten werden nicht übernommen.'))return;
    busy=true;
    try{
      if(!pending){persist(checked);pending=checked;}locked();notice.textContent='Sicherung und atomare Übernahme laufen …';
      const result=await request(pending);clearPending();checked=null;notice.textContent=`${result.imported} Artikel übernommen. Sicherung wurde geprüft. Bei erneutem Laden bleibt der Import erhalten.`;
      document.dispatchEvent(new Event('articles-imported'));
    }catch(error){if([409,422].includes(error.status)){clearPending();checked=null;}notice.textContent=error.message+(pending?' Übernahme unverändert wiederholen.':'');}
    finally{busy=false;locked();}
  });
  try{pending=JSON.parse(sessionStorage.getItem(storage)||'null');if(pending){panel.hidden=false;toggle.setAttribute('aria-expanded','true');notice.textContent='Ein Importausgang ist noch offen. Die gespeicherte Übernahme unverändert wiederholen.';}}catch{notice.textContent='Gespeicherten Importvorgang nicht lesbar. Bestand vor einem neuen Import prüfen.';}
  window.addEventListener('beforeunload',event=>{if(pending){event.preventDefault();event.returnValue='';}});
  locked();
})();
