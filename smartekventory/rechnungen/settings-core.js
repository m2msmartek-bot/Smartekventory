(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EasySmartekSettingsCore = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function nextNumber(pattern, year, start, existing) {
    pattern = String(pattern || '').trim();
    if ((pattern.match(/\{NR\}/g) || []).length !== 1) throw new Error('Das Muster muss genau einmal {NR} enthalten.');
    if (!/^[A-Za-z0-9._{}-]{4,80}$/.test(pattern) || /\{(?!NR\}|JAHR\})/.test(pattern)) throw new Error('Ungültiges Nummernmuster.');
    if (!Number.isSafeInteger(start) || start < 1 || start > 99999999) throw new Error('Start muss eine positive ganze Zahl sein.');
    var used = new Set(existing.map(function(v){return String(v).toLowerCase();}));
    for (var n = start; n <= 99999999; n++) {
      var number = pattern.replace(/\{JAHR\}/g, String(year)).replace('{NR}', String(n).padStart(4,'0'));
      if (!used.has(number.toLowerCase())) return {number:number,next:n+1};
    }
    throw new Error('Kein freier Nummernbereich verfügbar.');
  }
  function parseRates(input) {
    var text=String(input || '').trim();
    if(!text) throw new Error('Mindestens ein Steuersatz ist erforderlich.');
    var result=[];
    text.split(';').forEach(function(part){var v=part.trim().replace(',', '.');if(!/^\d{1,3}(?:\.\d{1,3})?$/.test(v))throw new Error('Steuersatz ungültig.');var n=Number(v);if(n<0 || n>100)throw new Error('Steuersatz muss zwischen 0 und 100 liegen.');if(result.indexOf(n)<0)result.push(n);});
    return result;
  }
  function expiredArchiveIds(docs, days, now) {
    if(!Number.isSafeInteger(days)||days<1||days>3650||!Number.isFinite(now))throw new Error('Ungültige Aufbewahrungsdauer.');
    var threshold=now-days*86400000;
    return docs.filter(function(d){return d.archiviert===true && Number.isFinite(d.archiviertAm) && d.archiviertAm>0 && d.archiviertAm<=threshold;}).map(function(d){return d.id;});
  }
  function calculate(positions, mode, sign) {
    if(!Array.isArray(positions) || ['netto','brutto'].indexOf(mode)<0 || [1,-1].indexOf(sign)<0)throw new Error('Ungültige Berechnung.');
    var net=0, taxByRate={};
    positions.forEach(function(p){var qty=Number(p.menge), price=Number(p.preis), rate=Number(p.ust);if(!Number.isFinite(qty)||!Number.isFinite(price)||!Number.isFinite(rate)||qty<0||price<0||rate<0||rate>100||qty*price>1e10)throw new Error('Ungültige Position.');var line=Math.round((qty*price+Number.EPSILON)*100);var netLine=mode==='brutto'?Math.round(line/(1+rate/100)):line;var taxLine=mode==='brutto'?line-netLine:Math.round(netLine*rate/100);net+=netLine;taxByRate[rate]=(taxByRate[rate]||0)+taxLine;});
    var tax=Object.keys(taxByRate).reduce(function(a,k){return a+taxByRate[k];},0);var byRate={};Object.keys(taxByRate).forEach(function(k){byRate[k]=sign*taxByRate[k]/100;});
    return {netto:sign*net/100,ust:byRate,ustSum:sign*tax/100,brutto:sign*(net+tax)/100};
  }
  function stationeryLayer(profile, assets, values, page, columns, pageCount) {
    if(!profile || profile.schema!=='stationery-profile-v2') return '';
    assets=assets||{};values=values||{};page=page==='next'?'next':'first';columns=Array.isArray(columns)?columns:[];
    function escape(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
    function mm(x,max){x=Number(x);return Number.isFinite(x)?Math.max(0,Math.min(max,x)):0;}
    function color(x){return /^#[0-9a-f]{6}$/i.test(x||'')?x:'#000000';}
    function bounds(x){return 'left:'+(mm(x.xMm,210)/210*100)+'%;top:'+(mm(x.yMm,297)/297*100)+'%;width:'+(mm(x.widthMm,210)/210*100)+'%;height:'+(mm(x.heightMm,297)/297*100)+'%;';}
    function first(x){return x.page==='all'||x.page===page||x.page===undefined;}
    var markup='';
    (Array.isArray(profile.elements)?profile.elements.slice(0,24):[]).forEach(function(x){if(!x||!first(x))return;var style=bounds(x);if(x.type==='rect')markup+='<span class="stationery-shape" style="'+style+'background:'+color(x.color)+'"></span>';else if(x.type==='image'&&typeof x.asset==='string'&&Object.prototype.hasOwnProperty.call(assets,x.asset)){var asset=assets[x.asset],src=/^[a-f0-9]{64}$/.test(asset)?'../belege/api.php?bild='+asset:/^vorlagen\/[a-z0-9-]+\.png$/.test(asset)?'../belege/'+asset:'';if(src)markup+='<img class="stationery-shape" alt="" style="'+style+'" src="'+src+'">';}});
    (Array.isArray(profile.overlays)?profile.overlays.slice(0,16):[]).forEach(function(x){if(!x||!first(x))return;var label=String(x.text||'').replace(/\{\{([^{}]+)\}\}/g,function(_,key){return Object.prototype.hasOwnProperty.call(values,key)?String(values[key]):'['+key+']';});var align=['left','center','right'].indexOf(x.align)>=0?x.align:'left';var size=mm(x.sizePt,40)*0.3527778/210*100;markup+='<span class="stationery-text" style="'+bounds(x)+'height:auto;font-size:'+size+'cqw;color:'+color(x.color)+';text-align:'+align+';font-weight:'+(x.bold?'700':'400')+'">'+escape(label)+'</span>';});
    var positions=Array.isArray(profile.columnsXMm)?profile.columnsXMm:[];
    columns.slice(0,4).forEach(function(column,i){
      if(typeof column!=='string'||!column.trim()) return;
      var lines=column.split(/\r?\n/).filter(function(line){return line.trim();});
      var x=mm(positions[i],210), top=mm(profile.footerTopMm,297), width=mm(profile.columnWidthMm,210);
      var size=mm(profile.footerFontPt,40)*0.3527778/210*100, lh=Number(profile.footerLineHeight);
      if(!Number.isFinite(lh)||lh<0.5||lh>3)lh=1.25;
      var content=lines.map(function(line,index){return '<div style="color:'+color(index===0?profile.headingColor:profile.textColor)+';font-weight:'+(index===0&&profile.headingBold?'700':'400')+'">'+escape(line)+'</div>';}).join('');
      markup+='<div class="stationery-column" style="position:absolute;left:'+(x/210*100)+'%;top:'+(top/297*100)+'%;width:'+(width/210*100)+'%;font-size:'+size+'cqw;line-height:'+lh+';overflow-wrap:anywhere">'+content+'</div>';
    });
    if(profile.showPageNumber){
      var n=Number(values['page.number']), count=Number(pageCount), align=['left','center','right'].indexOf(profile.pageNumberAlign)>=0?profile.pageNumberAlign:'right';
      if(Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(count)&&count>=n){
        var left=mm(profile.bodyLeftMm,210),right=mm(profile.bodyRightMm,210),pt=mm(profile.pageNumberFontPt,40)*0.3527778/210*100;
        markup+='<div class="stationery-page-number" style="position:absolute;top:'+(mm(profile.pageNumberTopMm,297)/297*100)+'%;left:'+(left/210*100)+'%;right:'+(right/210*100)+'%;font-size:'+pt+'cqw;color:'+color(profile.pageNumberColor)+';text-align:'+align+'">Seite '+n+' von '+count+'</div>';
      }
    }
    return markup;
  }
  return {nextNumber:nextNumber,parseRates:parseRates,expiredArchiveIds:expiredArchiveIds,calculate:calculate,stationeryLayer:stationeryLayer};
});
