import {useCallback,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TemplateFields,emptyTemplate,type TemplateForm} from './billing-template-fields';
import {billingDocumentLabels} from './billing-template-client';
import {normalizeBillingTemplate} from '../lib/billing-template-validation';
import {renderAdaptiveInvoice} from '../lib/billing-adaptive-layout-pdf.mjs';
import type {BillingTemplateFields} from '../lib/billing-template-types';

// Smartekventory · Dokumentenbuilder2: Belegvorlagen mit anpassbarem Layout aus ErpCorePro.
// Speichern über belege/api.php (Revisionen, Konfliktprüfung). PDF-Vorschau nur mit Testdaten.
type Saved={id:string;revision:number;fields:BillingTemplateFields;updatedAt:number};
type HistoryRow={id:string;name:string;revision:number;reason:string;createdAt:number};
const token=document.getElementById('root')!.dataset.token??'';
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
async function call(init?:RequestInit,query='?bereich=vorlagen'){
 const r=await fetch('api.php'+query,{credentials:'same-origin',...init});let body:any=null;try{body=await r.json();}catch{/* keine JSON-Antwort */}
 if(r.status===401)throw new Error('Nicht mehr angemeldet. Bitte Smartekventory neu laden und anmelden.');
 if(!r.ok)throw new Error(body?.error??'Server antwortet mit Status '+r.status+'.');
 return body;
}
const post=(body:object)=>call({method:'POST',headers:{'Content-Type':'application/json','X-Token':token},body:JSON.stringify(body)},'');
async function toPngDataUrl(src:Blob):Promise<string>{
 const url=URL.createObjectURL(src);try{const img=new Image();img.src=url;await img.decode();
 const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d')!.drawImage(img,0,0);return c.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}
}
let fontBytes:Uint8Array|null=null;
async function font(){if(!fontBytes)fontBytes=new Uint8Array(await (await fetch('schrift/DejaVuSans.ttf')).arrayBuffer());return fontBytes;}
const today=new Date().toISOString().slice(0,10);
/** Feste Testdaten für die Vorschau: keine echten Kunden- oder Bankdaten. */
function snapshot(t:BillingTemplateFields){
 return {preview:true,template:t,number:'TEST-0001',documentDate:today,performanceDate:today,customerNumber:'K-TEST',previewDocument:{dueDate:today,shippingAddress:'Testkunde\nMusterweg 2\n12345 Musterstadt',references:['TEST-BESTELLUNG']},
  issuer:{legalName:t.brandName||'Beispiel-Aussteller',owner:'Max Muster',email:'info@example.test',taxNumber:'',vatId:'',address:{street:'Musterstraße 1',postalCode:'12345',city:'Musterstadt',country:'DE'},bank:{name:'',iban:'',bic:'',accountHolder:''},paymentTerms:{text:''}},
  fields:{currency:'EUR',priceBasis:'net',reference:'TEST-REF',note:'Testhinweis',source:{orderNumber:'TEST-BESTELLUNG'},customer:{id:'K-TEST',name:'Testkunde GmbH',billingAddress:'Musterweg 2\n12345 Musterstadt'},
   lines:[{lineId:'l1',sku:'A-100',name:'Testartikel',quantity:'2',unit:'Stk',unitPrice:'10.00',taxRate:'19',discountPercent:'0'},{lineId:'l2',sku:'A-200',name:'Versandpauschale',quantity:'1',unit:'psch',unitPrice:'4.90',taxRate:'19',discountPercent:'0'}]},
  calculation:{minorDigits:2,lines:[{lineId:'l1',lineNetMinor:'2000',grossMinor:'2380'},{lineId:'l2',lineNetMinor:'490',grossMinor:'583'}],taxGroups:[{taxRate:'19',netMinor:'2490',taxMinor:'473'}],totals:{netMinor:'2490',grossMinor:'2963',discountMinor:'0'}}};
}
async function sha256(b:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}

function App(){
 const [list,setList]=useState<Saved[]>([]),[history,setHistory]=useState<HistoryRow[]>([]),[sel,setSel]=useState<string>('neu');
 const [form,setForm]=useState<TemplateForm>(emptyTemplate()),[reason,setReason]=useState(''),[busy,setBusy]=useState(false);
 const [msg,setMsg]=useState(''),[err,setErr]=useState(''),[pdf,setPdf]=useState(''),[logoNotice,setLogoNotice]=useState('');
 const load=useCallback(async()=>{const r=await call();setList(r.templates);setHistory(r.history);return r.templates as Saved[];},[]);
 useEffect(()=>{load().catch(e=>setErr(e.message));},[load]);
 const current=list.find(t=>t.id===sel);
 function pick(id:string){setSel(id);setMsg('');setErr('');setPdf('');const t=list.find(x=>x.id===id);setForm(t?JSON.parse(JSON.stringify(t.fields)):emptyTemplate());}
 async function upload(file:File){setLogoNotice('');try{if(file.size>2097152)throw new Error('Logo höchstens 2 MiB.');const r=await post({action:'uploadAsset',dataUrl:await toPngDataUrl(file)});setForm(f=>({...f,logoImageId:r.sha256}));setLogoNotice('Logo hochgeladen ('+r.width+' × '+r.height+' px). Erst „Speichern“ übernimmt es in die Vorlage.');}catch(e:any){setLogoNotice(e.message);}}
 function valid():BillingTemplateFields{return normalizeBillingTemplate(form as BillingTemplateFields) as BillingTemplateFields;}
 async function save(){setBusy(true);setMsg('');setErr('');try{const fields=valid();const r=await post({action:'saveTemplate',requestId:rid(),id:current?.id??null,expectedRevision:current?.revision??0,fields,reason});await load();setSel(r.template.id);setForm(JSON.parse(JSON.stringify(r.template.fields)));setReason('');setMsg('Gespeichert als Revision '+r.template.revision+'.');}catch(e:any){setErr(e.message);}finally{setBusy(false);}}
 async function preview(){setErr('');setPdf('');try{const t=valid();if(!t.adaptiveLayout)throw new Error('Die PDF-Vorschau gibt es nur mit anpassbarem Layout. Oben eine Marke „· anpassbar“ wählen.');if(t.documentType!=='invoice')throw new Error('Die PDF-Vorschau gibt es vorerst nur für Rechnungen.');
  const s:any=snapshot(t);if(t.logoImageId){const bytes=new Uint8Array(await (await fetch('api.php?bild='+t.logoImageId)).arrayBuffer());s.logoBytes=bytes;s.logoProof={sha256:await sha256(bytes),size:bytes.length,mime:'image/png'};}
  const out=await renderAdaptiveInvoice(s,await font());setPdf(URL.createObjectURL(new Blob([out],{type:'application/pdf'})));}catch(e:any){setErr(e.message);}}
 const logoUrl=form.logoImageId&&/^[0-9a-f]{64}$/.test(form.logoImageId)?'api.php?bild='+form.logoImageId:undefined;
 return <div className="belege"><div className="belege-head"><h1>Dokumentenbuilder2</h1><p className="note">Belegvorlagen mit anpassbarem Layout aus ErpCorePro: je Belegart, Sprache und Marke. Die PDF-Vorschau nutzt nur Testdaten. Echte Bankdaten nicht eintragen, sondern Platzhalter wie {'{{issuer.bank.iban}}'} verwenden.</p></div>
  <div className="toolbar" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:12}}><select value={sel} onChange={e=>pick(e.target.value)}><option value="neu">+ Neue Vorlage</option>{list.map(t=><option key={t.id} value={t.id}>{t.fields.name} · {billingDocumentLabels[t.fields.documentType]} · {t.fields.language} · Rev. {t.revision}</option>)}</select>
   <input placeholder="Grund der Änderung (optional)" value={reason} maxLength={300} onChange={e=>setReason(e.target.value)} style={{minWidth:260}}/>
   <button className="button primary" disabled={busy} onClick={save}>Speichern</button><button className="button" onClick={preview}>PDF-Vorschau</button>
   {msg&&<span role="status" className="ok">{msg}</span>}</div>
  {err&&<p role="alert" className="error-box">{err}</p>}
  <div style={{display:'grid',gridTemplateColumns:pdf?'minmax(0,1fr) 520px':'1fr',gap:16}}><div className="dok2-form"><TemplateFields value={form} onChange={setForm} disabled={busy} onLogoUpload={upload} logoPreviewUrl={logoUrl} logoNotice={logoNotice}/></div>
   {pdf&&<div><iframe title="PDF-Vorschau" src={pdf} style={{width:'100%',height:'80vh',border:'1px solid #DCE2E6',borderRadius:8,position:'sticky',top:12}}/></div>}</div>
  <details style={{marginTop:16}}><summary>Änderungsverlauf ({history.length})</summary><table><thead><tr><th>Zeit</th><th>Vorlage</th><th>Revision</th><th>Grund</th></tr></thead><tbody>{history.map((h,i)=><tr key={i}><td>{new Date(h.createdAt).toLocaleString('de-DE')}</td><td>{h.name}</td><td>{h.revision}</td><td>{h.reason}</td></tr>)}</tbody></table></details>
 </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
