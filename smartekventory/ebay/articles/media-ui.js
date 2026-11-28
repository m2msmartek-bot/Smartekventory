'use strict';
(() => {
  const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const panel=el('section','');panel.id='article-media';panel.hidden=true;
  document.querySelector('#edit-form .split').before(panel);
  panel.append(el('h3','Bilder'),el('p','Bilder werden separat sofort gespeichert. JPEG, PNG oder WebP bis 3 MB; maximal 20 Bilder / 12 MB je Artikel. Für eigene Vorlagen den Platzhalter {{images}} verwenden.'));
  const controls=el('div','');controls.className='toolbar';const label=el('label','Bilddatei'),input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';label.append(input);
  const upload=el('button','Bild hochladen'),refresh=el('button','Bilder neu laden');upload.type=refresh.type='button';controls.append(label,upload,refresh);
  const status=el('p','');status.setAttribute('role','status');const gallery=el('div','');gallery.className='media-grid';panel.append(controls,status,gallery);
  let article=0,busy=false,selected=null,pending=null,sequence=0;
  function lock(){input.disabled=busy||!!pending||!article;upload.disabled=busy||!article||(!selected&&!pending);refresh.disabled=busy||!article;}
  async function api(body){const response=await fetch(body?'media-api.php':`media-api.php?article_id=${article}`,body?{method:'POST',body}:{});let data;try{data=await response.json();}catch{throw new Error('Serverantwort unklar. Upload unverändert wiederholen.');}if(!response.ok){const error=new Error(data.error||'Bildaktion fehlgeschlagen.');error.status=response.status;throw error;}return data;}
  function action(values){const data=new FormData();for(const [key,value]of Object.entries({...values,csrf:document.querySelector('meta[name="csrf"]').content,article_id:article}))data.append(key,value);return data;}
  async function reload(){
    const seq=++sequence,record=article;if(!record)return;
    const result=await api();if(seq!==sequence||record!==article)return;gallery.replaceChildren();
    for(const image of result.images){
      const card=el('div','');card.className='media-card';const img=document.createElement('img');img.src=`media-api.php?image=${image.id}`;img.alt=image.name;img.loading='lazy';
      const caption=el('p',`${image.name} · ${image.width} × ${image.height}${image.active?'':' · ausgeblendet'}`),button=el('button',image.active?'Ausblenden':'Wieder anzeigen');button.type='button';
      button.addEventListener('click',async()=>{if(busy||pending)return;busy=true;button.disabled=true;lock();try{await api(action({action:'visibility',id:image.id,revision:image.revision,active:image.active?0:1}));status.textContent='Bildanzeige gespeichert. Vorschau aktualisieren.';await reload();}catch(error){status.textContent=error.message;}finally{busy=false;lock();button.disabled=false;}});
      card.append(img,caption,button);gallery.append(card);
    }
    if(!result.images.length)gallery.textContent='Noch keine Bilder gespeichert.';
  }
  document.addEventListener('article-editor-record',async event=>{
    const next=event.detail.id;
    panel.hidden=event.detail.kind!=='article';if(panel.hidden)return;
    if(next!==article){article=next;sequence++;input.value='';selected=null;pending=null;gallery.replaceChildren();}
    status.textContent=article?'':'Artikel zuerst speichern, danach Bilder hinzufügen.';lock();try{await reload();}catch(error){status.textContent=error.message;}
  });
  input.addEventListener('change',()=>{selected=input.files[0]||null;lock();});
  upload.addEventListener('click',async()=>{
    if(busy||!article)return;
    if(!pending){if(!selected)return;if(selected.size>3000000){status.textContent='Bild überschreitet 3 MB.';return;}pending=action({action:'upload',request_id:crypto.randomUUID()});pending.append('image',selected);}
    busy=true;lock();status.textContent='Bild wird hochgeladen …';
    try{await api(pending);pending=null;selected=null;input.value='';status.textContent='Bild gespeichert. Vorschau aktualisieren.';try{await reload();}catch{status.textContent+=' Bilderliste konnte nicht aktualisiert werden.';}}
    catch(error){if([409,422].includes(error.status))pending=null;status.textContent=error.message;}
    finally{busy=false;lock();}
  });
  refresh.addEventListener('click',async()=>{try{await reload();}catch(error){status.textContent=error.message;}});
  document.getElementById('close').addEventListener('click',event=>{
    if(busy || (pending&&!confirm('Der Uploadausgang ist unklar. Trotzdem schließen? Vor erneutem Hochladen zuerst die Bilderliste prüfen.'))){event.preventDefault();event.stopImmediatePropagation();status.textContent='Upload zuerst abschließen oder unverändert wiederholen.';}
  },true);
  window.addEventListener('beforeunload',event=>{if(busy||pending){event.preventDefault();event.returnValue='';}});
})();
