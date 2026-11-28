(function(root){'use strict';
  function attach(panel,getBackground,saveBackground){
    if(!panel)return {selectProfile:function(){}};
    var active='',name='',pending=Object.create(null),seq=Object.create(null),busy=Object.create(null);
    function el(id){return panel.querySelector('#builder-bg-'+id);}
    function status(slot,text){el(slot+'-status').textContent=text;}
    function refresh(){var entry=pending[active];el('profile').textContent=active?'Ausgewähltes Profil: '+name:'Bitte im Builder ein Profil auswählen.';['first','next'].forEach(function(slot){el(slot).disabled=!active;el(slot+'-remove').disabled=!active;});el('save').disabled=!active;
      if(!entry){status('first','');status('next','');return;}
      status('first',entry.first?'Seite 1: Bild '+(entry.dirty?'ausgewählt':'gespeichert')+'.':'Seite 1: noch kein Bild.');
      status('next',entry.next?'Folgeseiten: eigenes Bild '+(entry.dirty?'ausgewählt':'gespeichert')+'.':'Folgeseiten: Bild von Seite 1.');
      el('message').textContent=entry.dirty?'Änderungen noch nicht gespeichert.':'';
    }
    function selectProfile(id,label){if(!/^[a-z0-9][a-z0-9-]{1,63}$/.test(id||''))id='';if(id===active){name=label||id;return;}active=id;name=label||id;if(id&&!pending[id]){var saved=getBackground(id)||{};pending[id]={first:saved.first||'',next:saved.next||'',dirty:false};seq[id]={first:0,next:0};busy[id]={first:false,next:false};}refresh();}
    ['first','next'].forEach(function(slot){
      el(slot).addEventListener('change',function(){var file=this.files&&this.files[0],id=active;if(!file||!id)return;var n=++seq[id][slot];busy[id][slot]=false;if(['image/png','image/jpeg'].indexOf(file.type)<0||file.size<1||file.size>500*1024){status(slot,'Bitte ein PNG oder JPEG mit höchstens 500 KB wählen.');this.value='';return;}busy[id][slot]=true;status(slot,'Bild wird geprüft …');var reader=new FileReader();
        reader.onerror=function(){if(seq[id][slot]===n){busy[id][slot]=false;if(active===id)status(slot,'Das Bild konnte nicht gelesen werden.');}};
        reader.onload=function(){if(seq[id][slot]!==n)return;var url=String(reader.result||'');if(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)){busy[id][slot]=false;if(active===id)status(slot,'Ungültiges Bildformat.');return;}var image=new Image();
          image.onerror=function(){if(seq[id][slot]===n){busy[id][slot]=false;if(active===id)status(slot,'Die Datei ist kein lesbares PNG- oder JPEG-Bild.');}};
          image.onload=function(){if(seq[id][slot]!==n)return;busy[id][slot]=false;if(image.naturalWidth<1||image.naturalHeight<1||image.naturalWidth>6000||image.naturalHeight>6000||image.naturalWidth*image.naturalHeight>24000000){if(active===id)status(slot,'Bild zu groß: maximal 6000 Pixel je Seite und 24 Megapixel.');return;}pending[id][slot]=url;pending[id].dirty=true;if(active===id)refresh();};image.src=url;
        };reader.readAsDataURL(file);
      });
      el(slot+'-remove').addEventListener('click',function(){if(!active)return;seq[active][slot]++;busy[active][slot]=false;pending[active][slot]='';pending[active].dirty=true;el(slot).value='';refresh();});
    });
    el('save').addEventListener('click',function(){if(!active)return;if(busy[active].first||busy[active].next){el('message').textContent='Bitte warten, bis die Bildprüfung abgeschlossen ist.';return;}try{saveBackground(active,pending[active]);pending[active].dirty=false;refresh();el('message').textContent='Hintergrundbilder für dieses Profil in diesem Browser gespeichert.';}catch(e){el('message').textContent=e.message||'Speichern fehlgeschlagen.';}});
    return {selectProfile:selectProfile};
  }
  root.EasySmartekBuilderControls={attach:attach};
})(typeof globalThis==='object'?globalThis:this);
