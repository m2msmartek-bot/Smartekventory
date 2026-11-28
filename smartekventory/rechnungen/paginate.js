/* Test-only A4 paginator. The same rendered sheets are used for preview and printing. */
(function(root){'use strict';
  function safe(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function valid(n,f,min,max){n=Number(n);return Number.isFinite(n)&&n>=min&&n<=max?n:f;}
  function paginate(host,profile,assets,values,columns,model,layer,backgrounds){
    if(!host||!profile||typeof layer!=='function')throw Error('Briefpapierprofil fehlt.');
    backgrounds=backgrounds||{};
    function validBackground(value){return typeof value==='string' && value.length<=700000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);}
    if(profile.background==='image' && !validBackground(backgrounds.first))throw Error('Bitte ein Hintergrundbild für Seite 1 auswählen und die Briefpapierdaten speichern.');
    if(profile.background==='image' && backgrounds.next && !validBackground(backgrounds.next))throw Error('Das Hintergrundbild für Folgeseiten ist ungültig.');
    (Array.isArray(profile.elements)?profile.elements:[]).forEach(function(x){if(x&&x.type==='image'&&(!x.asset||!assets||!(/^[a-f0-9]{64}$/.test(assets[x.asset]||'')||/^vorlagen\/[a-z0-9-]+\.png$/.test(assets[x.asset]||''))))throw Error('Ein Bild im Briefpapierprofil fehlt. Bitte das Profil im Builder prüfen und erneut speichern.');});
    var top=valid(profile.bodyTopMm,80,0,250),left=valid(profile.bodyLeftMm,20,0,100),right=valid(profile.bodyRightMm,20,0,100),bottom=valid(profile.bodyBottomMm,38,0,200);
    var foot=valid(profile.footerTopMm,266.5,0,297);if(columns.some(function(x){return String(x||'').trim();})) bottom=Math.max(bottom,297-foot+2);
    if(profile.showPageNumber)bottom=Math.max(bottom,297-valid(profile.pageNumberTopMm,260,0,297)+3);
    if(top+bottom>277||left+right>190)throw Error('Der Textbereich im Briefpapier ist für eine Rechnung zu klein.');
    host.innerHTML='';var pages=[], current;
    function page(){var sheet=document.createElement('section');sheet.className='invoice-sheet'; var background=document.createElement('div');background.className='invoice-stationery';sheet.appendChild(background);var body=document.createElement('div');body.className='invoice-sheet-body';body.style.cssText='top:'+top+'mm;bottom:'+bottom+'mm;left:'+left+'mm;right:'+right+'mm';sheet.appendChild(body);host.appendChild(sheet);current={sheet:sheet,body:body,background:background};pages.push(current);return current;}
    function fits(){return current.body.scrollHeight<=current.body.clientHeight+1;}
    function add(html){var block=document.createElement('div');block.className='invoice-block';block.innerHTML=html;current.body.appendChild(block);return block;}
    function atomic(html){var el=add(html);if(fits())return;el.remove();if(!current.body.children.length)throw Error('Ein Rechnungsbestandteil ist höher als der verfügbare Textbereich.');page();el=add(html);if(!fits())throw Error('Ein Rechnungsbestandteil ist höher als der verfügbare Textbereich.');}
    function splitText(text,make){text=String(text||'');if(!text){atomic(make('',true));return;}var first=true;while(text.length){var n=text.length, el=add(make(text,first));if(fits())return;el.remove();var lo=0,hi=n;while(lo<hi){var mid=Math.ceil((lo+hi)/2);el=add(make(text.slice(0,mid),first));var ok=fits();el.remove();if(ok)lo=mid;else hi=mid-1;}if(lo===0){if(!current.body.children.length)throw Error('Der Textbereich ist zu klein für eine Textzeile.');page();continue;}if(lo>0 && /[\uD800-\uDBFF]/.test(text.charAt(lo-1)) && /[\uDC00-\uDFFF]/.test(text.charAt(lo)))lo--;if(lo===0){if(!current.body.children.length)throw Error('Ein Zeichen passt nicht in den Textbereich.');page();continue;}if(lo<text.length){var boundary=text.slice(0,lo).search(/\s+\S*$/);if(boundary>lo/2)lo=boundary+1;}atomic(make(text.slice(0,lo),first));text=text.slice(lo);first=false;page();}}
    page();atomic('<div class="invoice-address">'+safe(model.company)+'<br><br>'+safe(model.customer)+'<br>'+safe(model.contact)+'<br>'+safe(model.city)+'</div><h3>'+safe(model.title)+' '+safe(model.number)+'</h3><div class="invoice-date">Datum: '+safe(model.date)+'</div>');
    model.items.forEach(function(item,i){splitText(item.text,function(part,first){return '<div class="invoice-item"><span>'+(first?(i+1):'')+'</span><span class="invoice-description">'+safe(part)+'</span><span>'+(first?safe(item.quantity):'')+'</span><span>'+(first?safe(item.price):'')+'</span><span>'+(first?safe(item.total):'')+'</span></div>';});});
    atomic('<div class="invoice-totals">'+model.totals.map(function(x){return '<div><span>'+safe(x[0])+'</span><span>'+safe(x[1])+'</span></div>';}).join('')+'</div>');
    if(model.due)atomic('<p>'+safe(model.due)+'</p>');
    if(model.text)splitText(model.text,function(part){return '<p class="invoice-paragraph">'+safe(part)+'</p>';});
    pages.forEach(function(p,i){var v=Object.assign({},values,{'page.number':i+1});var bg=profile.background==='image'?'<img class="invoice-background-image" alt="" src="'+(i===0?backgrounds.first:(backgrounds.next||backgrounds.first))+'">':'';p.background.innerHTML=bg+layer(profile,assets,v,i===0?'first':'next',columns,pages.length);var sheetRect=p.sheet.getBoundingClientRect(),rects=[];p.background.querySelectorAll('.stationery-column').forEach(function(c){var rect=c.getBoundingClientRect();if(rect.bottom>sheetRect.bottom || rect.right>sheetRect.right || rect.left<sheetRect.left)throw Error('Eine Fußspalte ist zu lang oder liegt außerhalb der Seite. Bitte Text oder Position anpassen.');if(rects.some(function(r){return rect.left<r.right && rect.right>r.left && rect.top<r.bottom && rect.bottom>r.top;}))throw Error('Fußspalten überlappen sich. Bitte Breite oder Position im Briefpapier ändern.');rects.push(rect);});});
    return pages.length;
  }
  root.EasySmartekPaginate=paginate;
})(typeof globalThis==='object'?globalThis:this);
