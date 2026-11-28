(function(root){'use strict';
  function imageFor(settings,id,mode,page){
    if(mode!=='image'||!id)return '';
    var entry=settings&&settings[id],bg=entry&&entry.backgrounds||{};
    var value=page==='next'?(bg.next||bg.first):bg.first;
    return typeof value==='string'&&value.length<=700000&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)?value:'';
  }
  function attach(frame,onProfile){
    if(!frame)return;
    frame.addEventListener('load',function(){
      var doc;try{doc=frame.contentDocument;if(!doc||!doc.documentElement)return;}catch(e){return;}
      var currentId='',currentMode='',scheduled=false;
      var style=doc.createElement('style');style.textContent='.smk-builder-image-hidden{visibility:hidden!important}';doc.head.appendChild(style);
      function selectByCaption(caption){var labels=doc.querySelectorAll('label');for(var i=0;i<labels.length;i++){var span=labels[i].querySelector('span'),select=labels[i].querySelector('select');if(span&&select&&span.textContent.trim()===caption)return select;}return null;}
      function update(){scheduled=false;if(!frame.isConnected){observer.disconnect();root.removeEventListener('storage',schedule);root.removeEventListener('smk-stationery-background-changed',schedule);return;}var profile=selectByCaption('Profil'),mode=selectByCaption('Hintergrund');if(profile){var previous=currentId;currentId=profile.value;if(currentId!==previous && typeof onProfile==='function')onProfile(currentId,profile.selectedOptions[0]?profile.selectedOptions[0].textContent:currentId);}if(mode)currentMode=mode.value;var data={};try{var raw=root.localStorage.getItem('smk-rechnungen-test-v1');var db=raw&&JSON.parse(raw);data=db&&db.einst&&db.einst.briefpapierDaten||{};}catch(e){}
        doc.querySelectorAll('.stationery-preview[data-page]').forEach(function(preview){var image=imageFor(data,currentId,currentMode,preview.getAttribute('data-page'));var desired=image?'url("'+image+'")':'';if(preview.style.backgroundImage!==desired)preview.style.backgroundImage=desired;if(preview.style.backgroundSize!==(image?'100% 100%':''))preview.style.backgroundSize=image?'100% 100%':'';if(preview.style.backgroundRepeat!==(image?'no-repeat':''))preview.style.backgroundRepeat=image?'no-repeat':'';
          var first=preview.firstElementChild;if(first&&first.textContent.trim()==='Kein Briefpapierbild geladen'){var has=first.classList.contains('smk-builder-image-hidden');if(image&&!has)first.classList.add('smk-builder-image-hidden');else if(!image&&has)first.classList.remove('smk-builder-image-hidden');}
        });
      }
      function schedule(){if(scheduled)return;scheduled=true;root.requestAnimationFrame(update);}
      var observer=new MutationObserver(schedule);observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class']});doc.addEventListener('change',schedule);doc.addEventListener('click',schedule);root.addEventListener('storage',schedule);root.addEventListener('smk-stationery-background-changed',schedule);schedule();
    });
  }
  root.EasySmartekBuilderPreview={attach:attach,imageFor:imageFor};
})(typeof globalThis==='object'?globalThis:this);
