(function(){'use strict';
const root=document.getElementById('p_team');if(!root)return;
const token=document.getElementById('team-session').value,$=id=>document.getElementById(id);let busy=false,pending=null,current=null;
const labels={offen:'Offen',in_bearbeitung:'In Bearbeitung',erledigt:'Erledigt'};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function date(s){const d=new Date(s);return Number.isNaN(d.getTime())?'Zeitpunkt unbekannt':d.toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});}
function dueDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return '';return s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4);}
function announce(text,error=false){const n=$('team-feedback');n.textContent=text;n.className=error?'team-error':'team-notice';}
function field(label,control){const l=el('label',label,'team-field');l.append(control);return l;}
function prioritySelect(value){const select=el('select');[['normal','Normal'],['hoch','Hoch'],['niedrig','Niedrig']].forEach(([v,l])=>{const o=el('option',l);o.value=v;o.selected=value===v;select.append(o)});return select;}
function drawTickets(){
 const list=$('team-tickets');list.dataset.loaded='true';list.replaceChildren();const term=$('team-search').value.trim().toLocaleLowerCase('de-DE'),filter=$('team-filter').value;
 const visible=current.tickets.slice().reverse().filter(t=>(filter==='alle'||filter==='aktiv'&&t.status!=='erledigt'||filter===t.status)&&(!term||(t.title+' '+t.description).toLocaleLowerCase('de-DE').includes(term)));
 if(!visible.length){list.append(el('p',current.tickets.length?'Keine passenden Tickets. Suche oder Filter anpassen.':'Noch keine Tickets. Erstelle die erste Aufgabe.','team-empty'));return;}
 visible.forEach(t=>{
  const node=el('article',undefined,'team-item team-ticket');const top=el('div',undefined,'team-ticket-top'),title=el('strong',t.title,'team-ticket-title'),badge=el('span',labels[t.status]||'Unbekannt','team-badge team-badge-'+t.status);top.append(title,badge);node.append(top);
  if(t.description)node.append(el('p',t.description,'team-description'));
  const meta=el('div',undefined,'team-ticket-meta');meta.append(el('span','Priorität: '+t.priority));if(t.dueDate)meta.append(el('span','Fällig: '+dueDate(t.dueDate)));meta.append(el('span','Aktualisiert: '+date(t.updatedAt)));node.append(meta);
  const row=el('div',undefined,'team-ticket-actions'),select=el('select');select.setAttribute('aria-label','Status für '+t.title);Object.entries(labels).forEach(([v,l])=>{const o=el('option',l);o.value=v;o.selected=t.status===v;select.append(o)});const button=el('button','Status speichern','team-small-button');button.type='button';button.addEventListener('click',()=>send({type:'ticket.status',id:t.id,expectedRevision:t.revision,status:select.value}));row.append(select,button);
  const detail=el('details',undefined,'team-edit');detail.append(el('summary','Bearbeiten'));const form=el('form',undefined,'team-edit-form'),titleInput=el('input');titleInput.required=true;titleInput.maxLength=150;titleInput.value=t.title;const description=el('textarea');description.maxLength=2000;description.value=t.description;const priority=prioritySelect(t.priority),due=el('input');due.type='date';due.value=t.dueDate||'';form.append(field('Aufgabe',titleInput),field('Beschreibung',description),field('Priorität',priority),field('Fällig am',due));const save=el('button','Änderungen speichern','team-small-button');save.type='submit';form.append(save);form.addEventListener('submit',e=>{e.preventDefault();send({type:'ticket.update',id:t.id,expectedRevision:t.revision,title:titleInput.value,description:description.value,priority:priority.value,dueDate:due.value});});detail.append(form);node.append(row,detail);list.append(node);
 });
}
function render(data){
 if(!data||!Array.isArray(data.messages)||!Array.isArray(data.tickets)||data.identity!=='Gemeinsamer Zugang'||!data.counts||!Number.isSafeInteger(data.totalTickets)||!Number.isSafeInteger(data.totalMessages))throw Error('Teamdaten konnten nicht eindeutig bestätigt werden.');current=data;
 $('team-count-open').textContent=data.counts.offen;$('team-count-progress').textContent=data.counts.in_bearbeitung;$('team-count-done').textContent=data.counts.erledigt;$('team-count-messages').textContent=data.totalMessages;
 $('team-ticket-foot').textContent=data.totalTickets>data.tickets.length?'Die letzten '+data.tickets.length+' von '+data.totalTickets+' Tickets werden angezeigt. Suche und Filter gelten für diese Auswahl.':'';
 $('team-message-foot').textContent=data.totalMessages>data.messages.length?'Die letzten '+data.messages.length+' von '+data.totalMessages+' Nachrichten werden angezeigt.':'';
 const messages=$('team-messages');messages.replaceChildren();if(!data.messages.length)messages.append(el('p','Noch keine Nachrichten. Starte den Austausch.','team-empty'));data.messages.forEach(m=>{const node=el('article',undefined,'team-message');const meta=el('div',undefined,'team-message-head');meta.append(el('span','G','team-avatar'),el('strong',m.author),el('time',date(m.at)));node.append(meta,el('p',m.text));messages.append(node)});messages.scrollTop=messages.scrollHeight;drawTickets();
}
async function request(options){const r=await fetch('team-api.php',{credentials:'same-origin',cache:'no-store',...options});let data;try{data=await r.json()}catch{throw Error('Serverantwort nicht lesbar. Bitte erneut versuchen.')}if(!r.ok){const e=Error(data.error||'Teamdaten nicht verfügbar.');e.definitive=r.status>=400&&r.status<500;throw e;}return data;}
async function load(){if(busy)return;busy=true;try{render(await request());announce('Aktualisiert um '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr.')}catch(e){announce(e.message,true)}finally{busy=false;}}
async function send(command){if(busy)return;if(pending){announce('Ein Speicherergebnis ist offen. Bitte zuerst „Offenen Vorgang klären“ wählen.',true);return}pending=JSON.stringify({...command,requestId:crypto.randomUUID()});return await retry();}
async function retry(){if(!pending||busy)return;busy=true;try{const data=await request({method:'POST',headers:{'Content-Type':'application/json','X-Token':token},body:pending});render(data);pending=null;$('team-retry').hidden=true;announce('Gespeichert.');return true;}catch(e){if(e.definitive){pending=null;$('team-retry').hidden=true;}else $('team-retry').hidden=false;announce(e.message+(pending?' Der ursprüngliche Vorgang kann sicher erneut geprüft werden.':''),true);return false;}finally{busy=false;}}
$('team-reload').addEventListener('click',load);$('team-retry').addEventListener('click',retry);$('team-search').addEventListener('input',()=>{if(current)drawTickets()});$('team-filter').addEventListener('change',()=>{if(current)drawTickets()});
$('team-new').addEventListener('click',()=>{$('team-ticket-form').hidden=false;$('team-title').focus()});$('team-cancel').addEventListener('click',()=>{$('team-ticket-form').hidden=true});
$('team-message-form').addEventListener('submit',async e=>{e.preventDefault();const input=$('team-message');if(await send({type:'message.create',text:input.value}))input.value='';});
$('team-ticket-form').addEventListener('submit',async e=>{e.preventDefault();if(await send({type:'ticket.create',title:$('team-title').value,description:$('team-description').value,priority:$('team-priority').value,dueDate:$('team-due').value})){e.target.reset();e.target.hidden=true;}});
document.querySelectorAll('button[data-t="team"]').forEach(b=>b.addEventListener('click',load));if(location.hash==='#team')load();
})();
