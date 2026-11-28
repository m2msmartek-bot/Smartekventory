import {useCallback,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Editor,{ProfileBar,type StationeryProfile} from './stationery-profile-editor.tsx';
import {emptyStationeryProfile,stationeryProfileErrors} from '../lib/stationery-profile.mjs';

// Smartekventory · Belege · Briefpapier: Profile je Marke mit Editor, Vorschau vor dem Speichern und Revisionen.
declare const VORLAGEN:{key:string;label:string;profile:StationeryProfile;assets:Record<string,string>;website:string}[];
type Item={id:string;name:string;template:string|null;profile:StationeryProfile;saved:StationeryProfile|null;revision:number;urls:Record<string,string>;shas:Record<string,string|null>};
type Saved={id:string;name:string;template:string|null;profile:StationeryProfile;assets:Record<string,string>;revision:number;updatedAt:number};
type HistoryRow={id:string;name:string;revision:number;reason:string;createdAt:number};
const token=document.getElementById('root')!.dataset.token??'';
const clone=<T,>(x:T):T=>JSON.parse(JSON.stringify(x));
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const bild=(sha:string)=>'api.php?bild='+sha;
const columns=['Bankinstitut:\nKontoinhaber Max Muster\nIBAN DE00 0000 0000 0000 0000 00\nBIC TESTDEFFXXX','Angaben zum Unternehmen:\nGeschäftsinhaber Max Muster\nSteuernummer …\nUSt-ID …','Richtlinien Deutschland:\nWEEE-Reg.-Nr. …\nBattG-Reg.-Nr. …\nLUCID-Nr. …','Ligne directrice France:\nLéko …\nEEE …\n(UIN) …'];
const values=(name:string,website:string)=>({'issuer.address.street':'Musterstraße 1','issuer.address.postalCode':'12345','issuer.address.city':'Musterstadt','issuer.owner':'Max Muster','brand.phone':'+49 000 000000','brand.email':'info@example.test','brand.name':name,'brand.website':website||'www.example.test'});
const slug=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'profil';
async function call(init?:RequestInit,query='?bereich=briefpapier'){
 const r=await fetch('api.php'+query,{credentials:'same-origin',...init});let body:any=null;try{body=await r.json();}catch{/* keine JSON-Antwort */}
 if(r.status===401)throw new Error('Nicht mehr angemeldet. Bitte Smartekventory neu laden und anmelden.');
 if(!r.ok)throw new Error(body?.error??'Server antwortet mit Status '+r.status+'. Bitte später erneut versuchen.');
 return body;
}
const post=(body:object)=>call({method:'POST',headers:{'Content-Type':'application/json','X-Token':token},body:JSON.stringify(body)},'');
/** Liest eine Bilddatei und wandelt sie bei Bedarf in PNG um (der Server nimmt nur PNG an). */
async function toPngDataUrl(src:Blob):Promise<string>{
 const url=await new Promise<string>((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(new Error('Datei konnte nicht gelesen werden.'));r.readAsDataURL(src);});
 if(url.startsWith('data:image/png;'))return url;
 const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(new Error('Bildformat wird vom Browser nicht unterstützt. Bitte PNG verwenden.'));img.src=url;});
 const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d')!.drawImage(img,0,0);return c.toDataURL('image/png');
}
const fromTemplate=(t:typeof VORLAGEN[number],id:string,name:string):Item=>({id,name,template:t.key,profile:clone(t.profile),saved:null,revision:0,urls:{...t.assets},shas:Object.fromEntries(Object.keys(t.assets).map(k=>[k,null]))});

function App(){
 const [items,setItems]=useState<Item[]|null>(null),[sel,setSel]=useState(''),[msg,setMsg]=useState(''),[error,setError]=useState(''),[saving,setSaving]=useState(false),[history,setHistory]=useState<HistoryRow[]>([]),[reason,setReason]=useState('');
 const load=useCallback(async()=>{
  try{const r=await call();const saved:Saved[]=r.profiles;setHistory(r.history);
   const list:Item[]=saved.map(p=>({id:p.id,name:p.name,template:p.template,profile:p.profile,saved:clone(p.profile),revision:p.revision,urls:Object.fromEntries(Object.entries(p.assets).map(([k,s])=>[k,bild(s)])),shas:{...p.assets}}));
   for(const t of VORLAGEN)if(!list.some(x=>x.id===t.key))list.push(fromTemplate(t,t.key,t.label));
   setItems(list);setSel(s=>s&&list.some(x=>x.id===s)?s:list[0].id);setError('');}
  catch(e){setError((e as Error).message);}
 },[]);
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{void load();},[load]);
 if(!items)return <main className="belege">{error?<p className="error-box" role="alert">{error} <button type="button" onClick={()=>void load()}>Neu laden</button></p>:<p className="note">Briefpapier wird geladen …</p>}</main>;
 const it=items.find(x=>x.id===sel)!;const tpl=VORLAGEN.find(t=>t.key===it.template);
 const patch=(f:(x:Item)=>Item)=>setItems(xs=>xs!.map(x=>x.id===sel?f(x):x));
 const upload=async(name:string,file:File)=>{
  setError('');try{const dataUrl=await toPngDataUrl(file);const r=await post({action:'uploadAsset',dataUrl});patch(x=>({...x,urls:{...x.urls,[name]:bild(r.sha256)},shas:{...x.shas,[name]:r.sha256}}));setMsg('Bild „'+name+'“ hochgeladen ('+r.width+' × '+r.height+' px). Erst mit „Speichern“ wird es im Profil übernommen.');}
  catch(e){setError((e as Error).message);}
 };
 const create=(name:string,base:string)=>{
  let id=slug(name);while(items.some(x=>x.id===id))id+='-2';
  let item:Item;
  if(base==='empty')item={id,name,template:null,profile:emptyStationeryProfile() as StationeryProfile,saved:null,revision:0,urls:{},shas:{}};
  else if(base.startsWith('template:'))item=fromTemplate(VORLAGEN.find(t=>t.key===base.slice(9))!,id,name);
  else item={...clone(it),id,name,saved:null,revision:0};
  setItems([...items,item]);setSel(id);setMsg('Profil „'+name+'“ angelegt. Es ist noch nicht gespeichert.');
 };
 const save=async(p:StationeryProfile)=>{
  const errs=stationeryProfileErrors(p);if(errs.length){setError('Profil hat noch Fehler: '+errs.slice(0,3).map((e:any)=>e.message??String(e)).join('; '));return;}
  setSaving(true);setError('');setMsg('');
  try{
   const shas:Record<string,string>={};
   for(const [k,url] of Object.entries(it.urls)){let sha=it.shas[k];
    if(!sha){const blob=await (await fetch(url)).blob();sha=(await post({action:'uploadAsset',dataUrl:await toPngDataUrl(blob)})).sha256 as string;}
    shas[k]=sha;}
   const r=await post({action:'saveProfile',id:it.id,name:it.name,template:it.template,profile:p,assets:shas,expectedRevision:it.revision,reason:reason.trim()||undefined,requestId:rid()});
   const s:Saved=r.profile;patch(x=>({...x,profile:s.profile,saved:clone(s.profile),revision:s.revision,shas:{...s.assets}}));setReason('');
   setMsg(r.replayed?'Bereits gespeichert (Wiederholung erkannt).':'Profil „'+s.name+'“ gespeichert (Revision '+s.revision+').');
   const h=await call();setHistory(h.history);
  }catch(e){setError((e as Error).message);}finally{setSaving(false);}
 };
 return <main className="belege">
  <header className="belege-head"><h1>Briefpapier</h1><p className="note">Briefpapier je Marke aus austauschbaren Bausteinen: Logo, Farbflächen, Linien, Dekoration, Textfelder und Fußspalten. Vor dem Speichern zeigt die Vorschau alle Änderungen. Die Vorschau nutzt Musterdaten; Adresse und Bankdaten kommen später aus dem Ausstellerprofil.</p></header>
  {msg&&<p className="ok" role="status">{msg}</p>}
  {it.revision===0&&<p className="badge-line"><span className="badge">Noch nicht gespeichert</span> Dieses Profil ist eine Voreinstellung oder neu angelegt.</p>}
  {error&&<p className="error-box" role="alert">{error}</p>}
  <label className="belege-reason">Grund der Änderung (fürs Protokoll, optional) <input value={reason} maxLength={300} onChange={e=>setReason(e.target.value)}/></label>
  <Editor key={it.id} profile={it.profile} defaults={tpl?.profile??it.saved??undefined} saved={it.saved??undefined} saving={saving}
   onChange={p=>patch(x=>({...x,profile:p}))} onSave={p=>void save(p)} assets={it.urls} onUploadAsset={(n,f)=>void upload(n,f)} sampleColumns={columns} previewValues={values(it.name,tpl?.website??'')}
   profileBar={<ProfileBar items={items.map(x=>({id:x.id,name:x.name}))} selectedId={sel} onSelect={id=>{setSel(id);setMsg('');setError('');}} onCreate={create}
    onRename={(id,name)=>{setItems(items.map(x=>x.id===id?{...x,name}:x));setMsg('Name geändert. Mit „Speichern“ übernehmen.');}}
    templates={VORLAGEN.map(x=>({id:x.key,label:x.label}))}/>}/>
  <details className="belege-history"><summary>Änderungsprotokoll ({history.length})</summary>{history.length===0?<p className="note">Noch keine Profile gespeichert.</p>:
   <table><thead><tr><th>Zeitpunkt</th><th>Profil</th><th>Rev.</th><th>Grund</th></tr></thead><tbody>{history.map(h=><tr key={h.id+h.revision}><td>{new Date(h.createdAt).toLocaleString('de-DE')}</td><td>{h.name}</td><td>{h.revision}</td><td>{h.reason}</td></tr>)}</tbody></table>}</details>
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
