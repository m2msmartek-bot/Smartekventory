import {useCallback,useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {EffectiveTable,EntryEditor} from './settings-scope-workspace.tsx';
import {DOCUMENT_TYPE_LABEL,LEVEL_LABEL,SETTING_LABEL,documentTypes,type EntryView} from '../lib/settings-scope-model.ts';
import {SETTING_DEFINITIONS,resolveAllSettings,type SettingContext,type SettingDocumentType,type SettingEntry} from '../lib/settings-scope-resolution.ts';

// Smartekventory · Belege · Einstellungen: wirksame Werte je Mandant, Shop, Dokumentart, Sprache und Vorlage mit Herkunft.
const SHOPS=[['','(kein Shop gewählt)'],['dieballerei','DieBallerei'],['filtertueten24','Filtertueten24'],['glandium','Glandium'],['rohrreinigungsschlauch24','Rohrreinigungsschlauch24'],['mm-smartek','M&M Smartek']];
type History=EntryView&{basedOnRevision:number};
type Read={entries:EntryView[];history:History[];capabilities:{save:boolean}};
const token=document.getElementById('root')!.dataset.token??'';
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
async function call(init?:RequestInit,query='?bereich=einstellungen'){
 const r=await fetch('api.php'+query,{credentials:'same-origin',...init});let body:any=null;try{body=await r.json();}catch{/* keine JSON-Antwort */}
 if(r.status===401)throw new Error('Nicht mehr angemeldet. Bitte Smartekventory neu laden und anmelden.');
 if(!r.ok)throw new Error(body?.error??'Server antwortet mit Status '+r.status+'. Bitte später erneut versuchen.');
 return body;
}
const scopeText=(s:EntryView['scope'])=>[LEVEL_LABEL[s.level],s.brand,s.documentType&&DOCUMENT_TYPE_LABEL[s.documentType],s.language,s.templateId].filter(Boolean).join(' · ');
const entryText=(e:EntryView['entry'])=>e.state==='set'?(typeof e.value==='boolean'?(e.value?'Ja':'Nein'):e.value===''?'(bewusst leer)':String(e.value)):e.state==='cleared'?'Override entfernt (erbt wieder)':'unbekannt';

function App(){
 const [context,setContext]=useState<SettingContext>({brand:null,documentType:'invoice',language:'de',templateId:null});
 const [read,setRead]=useState<Read|null>(null),[error,setError]=useState<string|null>(null),[notice,setNotice]=useState<string|null>(null),[busy,setBusy]=useState(false),[selected,setSelected]=useState<string|null>(null);
 const load=useCallback(async()=>{try{setRead(await call());setError(null);}catch(e){setError((e as Error).message);}},[]);
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{void load();},[load]);
 const effective=useMemo(()=>read?resolveAllSettings(read.entries.filter(e=>e.entry.state!=='cleared') as SettingEntry[],context):[],[read,context]);
 const definition=SETTING_DEFINITIONS.find(d=>d.key===selected)??null;
 async function save(d:Parameters<Parameters<typeof EntryEditor>[0]['onSave']>[0]){
  if(!definition)return;setBusy(true);setNotice(null);setError(null);
  try{const r=await call({method:'POST',headers:{'Content-Type':'application/json','X-Token':token},body:JSON.stringify({action:'saveEntry',key:definition.key,...d,requestId:rid()})},'');
   setNotice(r.replayed?'Bereits gespeichert (Wiederholung erkannt).':'Gespeichert: '+(SETTING_LABEL[definition.key]??definition.key)+', Revision '+r.entry.revision+'.');await load();}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 const text=(v:string)=>v.trim()===''?null:v.trim();
 return <main className="belege">
  <header className="belege-head"><h1>Einstellungen</h1><p className="note">Wirksamer Wert je Mandant, Shop, Dokumentart, Sprache und Vorlage. Die speziellere Ebene gewinnt: Vorlage vor Sprache vor Dokumentart vor Shop vor Mandant vor Systemstandard. Eine Zeile anklicken, um sie zu bearbeiten.</p></header>
  <form className="belege-context" onSubmit={e=>e.preventDefault()}>
   <label>Dokumentart <select value={context.documentType} onChange={e=>setContext({...context,documentType:e.target.value as SettingDocumentType})}>{documentTypes.map(t=><option key={t} value={t}>{DOCUMENT_TYPE_LABEL[t]}</option>)}</select></label>
   <label>Sprache <select value={context.language} onChange={e=>setContext({...context,language:e.target.value as 'de'|'en'})}><option value="de">Deutsch</option><option value="en">Englisch</option></select></label>
   <label>Shop <select value={context.brand??''} onChange={e=>setContext({...context,brand:text(e.target.value)})}>{SHOPS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <label>Vorlage <input placeholder="Vorlagen-ID, optional" defaultValue={context.templateId??''} onBlur={e=>setContext({...context,templateId:text(e.target.value)})}/></label>
  </form>
  {notice&&<p className="ok" role="status">{notice}</p>}
  {error&&<p className="error-box" role="alert">{error} <button type="button" onClick={()=>void load()}>Neu laden</button></p>}
  {!read&&!error&&<p className="note">Einstellungen werden geladen …</p>}
  {read&&<div className="belege-split"><section><EffectiveTable effective={effective} selected={selected} onSelect={setSelected}/></section>
   <aside>{definition?<EntryEditor key={definition.key+JSON.stringify(context)} definition={definition} context={context} entries={read.entries} canSave={read.capabilities.save} busy={busy} onSave={d=>void save(d)}/>:<p className="note">Links eine Einstellung wählen.</p>}</aside></div>}
  {read&&<details className="belege-history"><summary>Änderungsprotokoll ({read.history.length})</summary>{read.history.length===0?<p className="note">Noch keine Änderungen gespeichert.</p>:
   <table><thead><tr><th>Zeitpunkt</th><th>Einstellung</th><th>Ebene</th><th>Neuer Stand</th><th>Rev.</th><th>Grund</th></tr></thead><tbody>{read.history.map(h=><tr key={h.key+h.revision+scopeText(h.scope)}>
    <td>{new Date(h.createdAt).toLocaleString('de-DE')}</td><td>{SETTING_LABEL[h.key]??h.key}</td><td>{scopeText(h.scope)}</td><td>{entryText(h.entry)}</td><td>{h.revision}</td><td>{h.reason}</td></tr>)}</tbody></table>}</details>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
