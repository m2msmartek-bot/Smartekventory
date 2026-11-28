(function(){'use strict';
const root=document.getElementById('p_team');if(!root)return;
const token=document.getElementById('team-session').value, $=id=>document.getElementById(id);
let busy=false,pending=null;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function date(s){const d=new Date(s);return Number.isNaN(d.getTime())?'Zeitpunkt unbekannt':d.toLocaleString('de-DE');}
function announce(text,error=false){const n=$('team-feedback');n.textContent=text;n.className=error?'team-error':'team-notice';}
function render(data){
 if(!data||!Array.isArray(data.messages)||!Array.isArray(data.tickets)||data.identity!=='Gemeinsamer Zugang')throw Error('Teamdaten konnten nicht eindeutig bestätigt werden.');
 const messages=$('team-messages');messages.dataset.loaded='true';messages.replaceChildren();data.messages.slice().reverse().forEach(m=>{const node=el('article',undefined,'team-item');node.append(el('strong',m.author),el('span',' · '+date(m.at),'team-meta'),el('p',m.text));messages.append(node)});
 const tickets=$('team-tickets');tickets.dataset.loaded='true';tickets.replaceChildren();data.tickets.slice().reverse().forEach(t=>{const node=el('article',undefined,'team-item');node.append(el('strong',t.title),el('div','Priorität: '+t.priority+' · '+date(t.updatedAt),'team-meta'));if(t.description)node.append(el('p',t.description));const row=el('div',undefined,'team-row'),select=el('select');select.setAttribute('aria-label','Status für '+t.title);[['offen','Offen'],['in_bearbeitung','In Bearbeitung'],['erledigt','Erledigt']].forEach(([v,l])=>{const o=el('option',l);o.value=v;o.selected=t.status===v;select.append(o)});const button=el('button','Status speichern');button.type='button';button.addEventListener('click',()=>send({type:'ticket.status',id:t.id,expectedRevision:t.revision,status:select.value}));row.append(select,button);node.append(row);tickets.append(node)});
}
async function request(options){const r=await fetch('team-api.php',{credentials:'same-origin',cache:'no-store',...options});let data;try{data=await r.json()}catch{throw Error('Serverantwort nicht lesbar. Bitte erneut versuchen.')}if(!r.ok){const e=Error(data.error||'Teamdaten nicht verfügbar.');e.definitive=r.status>=400&&r.status<500;throw e;}return data;}
async function load(){if(busy)return;busy=true;try{render(await request());announce('Teamdaten aktualisiert.')}catch(e){announce(e.message,true)}finally{busy=false;}}
async function send(command){if(busy)return;if(pending){announce('Ein Speicherergebnis ist offen. Bitte zuerst „Offenen Vorgang klären“ wählen.',true);return}pending=JSON.stringify({...command,requestId:crypto.randomUUID()});return await retry();}
async function retry(){if(!pending||busy)return;busy=true;try{const data=await request({method:'POST',headers:{'Content-Type':'application/json','X-Token':token},body:pending});render(data);pending=null;$('team-retry').hidden=true;announce('Gespeichert.');return true;}catch(e){if(e.definitive){pending=null;$('team-retry').hidden=true;}else $('team-retry').hidden=false;announce(e.message+(pending?' Der ursprüngliche Vorgang kann sicher erneut geprüft werden.':''),true);return false;}finally{busy=false;}}
$('team-reload').addEventListener('click',load);$('team-retry').addEventListener('click',retry);
$('team-message-form').addEventListener('submit',async e=>{e.preventDefault();const input=$('team-message');if(await send({type:'message.create',text:input.value}))input.value='';});
$('team-ticket-form').addEventListener('submit',async e=>{e.preventDefault();if(await send({type:'ticket.create',title:$('team-title').value,description:$('team-description').value,priority:$('team-priority').value}))e.target.reset();});
document.querySelectorAll('button[data-t="team"]').forEach(b=>b.addEventListener('click',load));if(location.hash==='#team')load();
})();
