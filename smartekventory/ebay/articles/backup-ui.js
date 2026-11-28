'use strict';
(() => {
  const panel = document.getElementById('backups');
  const status = document.getElementById('backup-message');
  const list = document.getElementById('backup-list');
  const create = document.getElementById('backup-create');
  const toggle = document.getElementById('backup-toggle');
  let busy = false;
  async function request(body) {
    const response = await fetch('backup-api.php',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,csrf:document.querySelector('meta[name="csrf"]').content})}:{});
    let data;try{data=await response.json();}catch{throw new Error('Sitzung oder Serverantwort prüfen.');}
    if(!response.ok)throw new Error(data.error||'Sicherung nicht abgeschlossen.');
    return data;
  }
  async function refresh() {
    const data=await request();list.replaceChildren();
    for(const item of data.backups){
      const row=document.createElement('p'),button=document.createElement('button');
      row.append(document.createTextNode(`${item.created} · ${item.counts.articles} Artikel · ${item.counts.templates} Vorlagen · ${Math.ceil(item.bytes/1024)} KB `));
      button.type='button';button.textContent='Als separate Kopie wiederherstellen';
      const requestId=crypto.randomUUID();
      button.addEventListener('click',async()=>{
        if(busy||!confirm('Diese Sicherung als neue, separate Kopie wiederherstellen? Der aktive Bestand bleibt unverändert.'))return;
        busy=true;button.disabled=true;status.textContent='Kopie wird geprüft und wiederhergestellt …';
        try{const result=await request({action:'restore-copy',id:item.id,request_id:requestId});status.textContent=`Kopie geprüft: ${result.counts.articles} Artikel. Nicht aktiviert. Kennung: ${result.id}`;}
        catch(error){status.textContent=error.message;}finally{busy=false;button.disabled=false;}
      });
      row.append(button);list.append(row);
    }
    if(!data.backups.length)list.textContent='Noch keine Sicherungen vorhanden.';
  }
  toggle.addEventListener('click',async()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)try{await refresh();}catch(error){status.textContent=error.message;}});
  create.addEventListener('click',async()=>{
    if(busy)return;busy=true;create.disabled=true;status.textContent='Konsistente Sicherung wird erstellt und geprüft …';
    try{const result=await request({action:'create'});status.textContent=`Sicherung geprüft: ${result.counts.articles} Artikel, ${result.counts.templates} Vorlagen.`;try{await refresh();}catch{status.textContent+=' Liste konnte nicht neu geladen werden.';}}
    catch(error){status.textContent=error.message;}finally{busy=false;create.disabled=false;}
  });
})();
