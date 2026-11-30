<?php require_once __DIR__.'/auth.php'; require_auth(); if(empty($_SESSION['up'])){$_SESSION['up']=bin2hex(random_bytes(16));} ?><!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try{var _t=localStorage.getItem("smk_theme");if(_t)document.documentElement.setAttribute("data-theme",_t)}catch(e){}</script><title>Smartekventory</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Crect x='2' y='16' width='12' height='12' rx='2.5' fill='%23F2B705'/%3E%3Crect x='16' y='16' width='12' height='12' rx='2.5' fill='%230D2833'/%3E%3Crect x='9' y='2' width='12' height='12' rx='2.5' fill='%235DB4D3'/%3E%3C/svg%3E"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
/* Layout: dunkle Seitenleiste mit Navigation links, Arbeitsfläche rechts; Signalgelb nur als Marker */
:root{--bg:#ECEFF1;--card:#fff;--surface:#fff;--soft:#F4F6F7;--ink:#13232C;--mut:#5A6A73;--line:#DCE2E6;--nav:#0D2833;--navink:#B9CBD3;--accent:#F2B705;--acc:#1F6F8B;--grn:#1B7F4E;--red:#BF3A2B;--yel:#A86B00;--redbg:#FBE9E6;--yelbg:#FCF1D6;--grnbg:#E3F3EA;--shadow:0 1px 2px rgba(13,40,51,.06),0 4px 14px rgba(13,40,51,.05);--r:10px;--disp:'Bricolage Grotesque','Segoe UI',system-ui,sans-serif;--body:'Instrument Sans','Segoe UI',system-ui,sans-serif;color-scheme:light}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0A1317;--card:#122028;--surface:#122028;--soft:#0F1A21;--ink:#E5EDF0;--mut:#8DA0AA;--line:#223540;--nav:#07111A;--navink:#9FB4BE;--acc:#5DB4D3;--grn:#57C48B;--red:#FF8E7E;--yel:#F2C14E;--redbg:#3A2321;--yelbg:#3A3220;--grnbg:#173226;--shadow:none;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0A1317;--card:#122028;--surface:#122028;--soft:#0F1A21;--ink:#E5EDF0;--mut:#8DA0AA;--line:#223540;--nav:#07111A;--navink:#9FB4BE;--acc:#5DB4D3;--grn:#57C48B;--red:#FF8E7E;--yel:#F2C14E;--redbg:#3A2321;--yelbg:#3A3220;--grnbg:#173226;--shadow:none;color-scheme:dark}
*{box-sizing:border-box}html,body{margin:0}body{background:var(--bg);color:var(--ink);font:14px/1.5 var(--body);font-variant-numeric:tabular-nums}
.app{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh}
aside{background:var(--nav);color:var(--navink);padding:22px 14px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:22px}
.brand{display:flex;align-items:center;gap:10px;padding:0 8px;color:#fff;font:700 19px/1 var(--disp);letter-spacing:-.01em}
.brand svg{flex:none}.brand small{display:block;font:500 11px/1.3 var(--body);color:var(--navink);letter-spacing:0;margin-top:3px}
.tabs{display:flex;flex-direction:column;gap:2px;border:0;margin:0}
.tabs button{display:flex;align-items:center;gap:11px;width:100%;text-align:left;border:0;border-radius:8px;background:none;color:var(--navink);padding:10px 12px;font:600 14px var(--body);cursor:pointer;position:relative}
.tabs button svg{width:18px;height:18px;flex:none;opacity:.85}
.tabs button:hover{background:rgba(255,255,255,.07);color:#fff}
.tabs button.on{background:rgba(255,255,255,.1);color:#fff}
.tabs button.on::before{content:"";position:absolute;left:-14px;top:8px;bottom:8px;width:4px;border-radius:0 3px 3px 0;background:var(--accent)}
.tabs button:focus-visible,select:focus-visible,input:focus-visible,.btn:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.foot{margin-top:auto;font-size:12px;line-height:1.5;padding:0 8px;color:var(--navink);opacity:.8}
main{padding:26px 32px 48px;min-width:0}
.top{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.top h1{font:700 30px/1.1 var(--disp);letter-spacing:-.02em;margin:0;text-wrap:balance}
.top .sub{color:var(--mut);margin:0}
.area-search{position:relative;margin-left:auto;width:min(100%,320px)}.area-search label{margin-bottom:3px}.area-search input[type=search]{width:100%;max-width:none}.area-search-results{position:absolute;z-index:20;top:100%;left:0;right:0;max-height:300px;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:8px;box-shadow:var(--shadow)}.area-search-results[hidden]{display:none}.area-search-results button{display:block;width:100%;text-align:left;border:0;border-radius:0}.area-search-status{display:block;font-size:12px;color:var(--mut)}
.sub{color:var(--mut);margin-bottom:14px}
h2{font-family:var(--disp)}
h3{font:700 15px var(--disp);margin:0 0 12px;letter-spacing:-.005em}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;margin-bottom:16px;box-shadow:var(--shadow)}
.row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px}.row2 .card{margin-bottom:0}.row2{margin-bottom:16px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(176px,1fr));gap:12px;margin-bottom:16px}
.tile{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:13px 15px 12px;display:flex;flex-direction:column-reverse;gap:4px;box-shadow:var(--shadow)}
.tile span{color:var(--mut);font-size:12.5px}
.tile b{display:block;font:700 25px/1.1 var(--disp);letter-spacing:-.02em}
.tile.hl{background:var(--nav);border-color:var(--nav);color:#fff}.tile.hl span{color:var(--navink)}.tile.hl b{font-size:30px}.tile.hl b.neg{color:#FF9C8D}.tile.hl b.pos{color:#7FDDAA}
.neg{color:var(--red)}.pos{color:var(--grn)}
.params{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}
label{display:block;font-size:12.5px;color:var(--mut);margin-bottom:4px;font-weight:600}
input[type=number],input[type=search],select,select.sel{width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);font:inherit}
select,select.sel{width:auto;background:var(--soft)}
input[type=search]{max-width:300px;background:var(--soft) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%238a9aa3' stroke-width='2'%3E%3Ccircle cx='7' cy='7' r='5'/%3E%3Cpath d='m11 11 4 4'/%3E%3C/svg%3E") no-repeat 10px 50%;padding-left:32px}
.bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
button,.btn{padding:8px 13px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:600 13px var(--body);cursor:pointer}
button:hover,.btn:hover{background:var(--soft)}button.pri{background:var(--nav);color:#fff;border-color:var(--nav)}button.pri:hover{opacity:.9;background:var(--nav)}
.note{color:var(--mut);font-size:12.5px;margin-top:10px}
.tw{overflow:auto;max-height:66vh;border:1px solid var(--line);border-radius:8px}
table{border-collapse:separate;border-spacing:0;width:100%;background:var(--card)}
th,td{padding:8px 12px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
th{position:sticky;top:0;z-index:1;background:var(--soft);cursor:pointer;font-size:12px;font-weight:700;color:var(--mut);user-select:none;border-bottom:1px solid var(--line)}
th:hover{color:var(--ink)}th.l,td.l{text-align:left}td.n{white-space:normal;min-width:260px;max-width:380px;line-height:1.35}
tbody tr:hover td{background:var(--soft)}tbody tr:last-child td{border-bottom:0}
td.v{font-weight:700}
.pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700}.p-r{background:var(--redbg);color:var(--red)}.p-y{background:var(--yelbg);color:var(--yel)}.p-g{background:var(--grnbg);color:var(--grn)}.p-o{background:var(--line);color:var(--mut)}
.stack{display:flex;height:18px;border-radius:5px;overflow:hidden;gap:2px}.stack i{display:block;min-width:3px}
.legend{display:grid;gap:8px;margin-top:14px}.legend div{display:grid;grid-template-columns:12px auto 1fr;gap:4px 10px;align-items:baseline}.legend .dot{width:10px;height:10px;border-radius:3px;align-self:center}.legend b{font:700 15px var(--disp)}.legend span:last-child{color:var(--mut)}
.br{display:grid;grid-template-columns:minmax(120px,210px) 1fr 84px;gap:10px;align-items:center;margin:7px 0;font-size:13px}.bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bt{background:var(--soft);border-radius:4px;height:12px;display:block}.bt i{display:block;height:100%;border-radius:4px}.bv{text-align:right;font-weight:600}
.cols{display:flex;gap:6px;align-items:flex-end;height:170px;padding-top:8px;border-bottom:1px solid var(--line);background:repeating-linear-gradient(to top,transparent 0 41px,var(--line) 41px 42px)}
.cl{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;font-size:11px;min-width:18px;position:relative}.cl i{display:block;width:66%;border-radius:4px 4px 0 0;min-height:2px}.cv{color:var(--mut);margin-bottom:3px;font-size:11px}.cd{position:absolute;bottom:-20px;color:var(--mut)}
#f_day,#a_day{padding-bottom:22px}
.cnt{margin-left:auto}
.drop{display:block;border:2px dashed var(--line);border-radius:12px;padding:26px 18px;text-align:center;cursor:pointer;background:var(--soft);color:var(--mut)}
.drop b{display:block;font:700 16px var(--disp);color:var(--ink);margin-bottom:2px}.drop:hover,.drop.over{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,var(--soft))}
.dlist{margin-top:12px;display:grid;gap:6px}.dlist div{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:13px}
.dlist .fn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dlist .st{color:var(--mut)}.dlist .ok{color:var(--grn);font-weight:700}.dlist .no{color:var(--red);font-weight:700}
th,td{padding:8px 10px!important}
td.n{min-width:200px!important;max-width:300px!important;font-size:13px;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis}
td:first-child,th:first-child{position:sticky;left:0;background:var(--card);z-index:2;box-shadow:1px 0 0 var(--line)}th:first-child{background:var(--soft);z-index:3}
tbody tr:hover td:first-child{background:var(--soft)}
@media(max-width:520px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tile{padding:11px 12px}.tile b{font-size:20px}.tile.hl b{font-size:22px}main{padding:16px 12px 40px}}
.themebtn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#fff;border-radius:7px;padding:6px 10px;font:600 12px var(--body);cursor:pointer;margin-bottom:12px}
.themebtn:hover{background:rgba(255,255,255,.18)}
button.lnk{background:none;border:0;color:var(--acc);text-decoration:underline;padding:0;font:inherit;cursor:pointer}
td a{color:inherit;text-decoration:none;border-bottom:1px dotted var(--mut)}td a:hover{color:var(--acc);border-bottom-color:var(--acc)}
.zbar input[type=date]{padding:7px 9px;border:1px solid var(--line);border-radius:7px;font:inherit;background:var(--card);color:var(--ink)}
.zbar{flex-wrap:wrap}
#u_sel button:disabled{opacity:.45;cursor:not-allowed}
.tabs button{line-height:1.25}
#kalkframe,#schlauchframe,.belegeframe{width:100%;height:calc(100vh - 150px);min-height:560px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.cols.eng .cd{font-size:10px}
.cols.eng .cl{min-width:0}
.grp{font:700 10.5px/1 var(--body);letter-spacing:.09em;text-transform:uppercase;color:rgba(255,255,255,.42);padding:14px 12px 6px}
.grp:first-child{padding-top:2px}
section[hidden]{display:none}
@media(max-width:860px){.app{grid-template-columns:1fr}aside{position:static;height:auto;flex-direction:row;align-items:center;gap:10px;overflow-x:auto;padding:10px 12px}.brand small,.foot{display:none}.tabs{flex-direction:row}.tabs button{width:auto;white-space:nowrap}.tabs button.on::before{left:10px;right:10px;top:auto;bottom:0;height:3px;width:auto;border-radius:3px 3px 0 0}main{padding:18px 16px 40px}.top h1{font-size:24px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}

.change-corner{position:fixed;bottom:12px;left:14px;z-index:60;width:204px;display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--nav);color:#fff;border:1px solid #ffffff40;border-radius:8px;padding:10px 12px;box-shadow:var(--shadow);font-size:12px;text-align:left}
.change-corner:hover,.change-corner.on{background:var(--nav);border-color:var(--accent)}.change-corner small{font-size:10px;color:var(--navink)}aside{padding-bottom:72px;overflow-y:auto}.update-entry{max-width:980px}.update-entry time{font-size:12px;color:var(--mut)}.update-entry h2{font-size:19px;margin:8px 0 12px}.update-entry ul{padding-left:20px;line-height:1.8}.update-entry li{margin-bottom:6px}.updates-status{max-width:980px;background:var(--soft)}
@media(max-width:860px){aside{padding-bottom:10px;overflow-y:hidden}.change-corner{left:12px;bottom:12px;width:auto;max-width:calc(100vw - 24px);gap:14px}main{padding-bottom:100px}}
</style><link rel="stylesheet" href="team-v2.css?v=20261128-2">
</head><body><div class="app">
<aside><div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="16" width="12" height="12" rx="2.5" fill="#F2B705"/><rect x="16" y="16" width="12" height="12" rx="2.5" fill="#fff" opacity=".9"/><rect x="9" y="2" width="12" height="12" rx="2.5" fill="#5DB4D3"/></svg><div>Smartekventory<small>Verkauf, Werbung, Bestand</small></div></div>
<nav class="tabs" aria-label="Bereiche"><div class="grp">Amazon</div><button data-t="seller_dashboard" data-titel="Amazon · smartekex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>smartekex</button><button data-t="umsatz"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>Umsatz</button>
<button data-t="hinweise" data-titel="Amazon · Hinweise"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2 20h20L12 3ZM12 9v5m0 3v1"/></svg>Hinweise</button>
<button data-t="gebuehren"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.3 0-2.4-.5-3-1.5M12 6v2M12 16v2"/></svg>Gebühren</button>
<button data-t="werbung"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2l11 5V6L3 11ZM14 9a4 4 0 0 1 0 6M7 14l1 5h3l-1-4"/></svg>Werbung</button>
<button data-t="bestand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8"/></svg>Bestand</button>
<button data-t="probleme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3ZM12 10v4M12 17v.5"/></svg>Probleme</button>
<button data-t="einsendungen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19.5a1.5 1.5 0 1 0 0-.1M17 19.5a1.5 1.5 0 1 0 0-.1"/></svg>Vorschlag FBA - Einsendungen</button>
<div class="grp">eBay</div><button data-t="ebay_umsatz" data-titel="eBay · Umsatz"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M19 9l-5 5-4-4-3 3"/></svg>Umsatz</button><button data-t="ebay_gebuehren" data-titel="eBay · Gebühren"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 1-3 2.2 0 2.8 6 1.6 6 4.3 0 1.3-1.3 2.3-3 2.3a3 3 0 0 1-3-1.6"/></svg>Gebühren</button><button data-t="ebay_werbung" data-titel="eBay · Werbung"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>Werbung</button><button data-t="ebay_angebote" data-titel="eBay · Angebote"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v13H3z"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/></svg>Angebote</button><div class="grp">Shopify</div><button data-t="shopify_dieballerei" data-titel="Shopify · DieBallerei"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M19 9l-5 5-4-4-3 3"/></svg>DieBallerei</button><div class="grp">Werkzeuge</div><button data-t="kalkulator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h2M8 15h2M14 11h2M14 15h2"/></svg>Kalkulator</button>
<button data-t="schlauchkalkulation" data-titel="Kalkulation für Eigenproduktion Schläuche"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h2M8 15h2M14 11h2M14 15h2"/></svg>Eigenproduktion Schläuche</button>
<button data-t="daten"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>Daten</button><div class="grp">Vergleich</div><button type="button" data-t="rechnungsvergleich" data-titel="Rechnungssysteme vergleichen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l3 3v15H6zM15 3v4h4M9 11h6M9 15h6"/></svg>Rechnungssysteme</button><button data-t="belege_rechnungen" data-titel="Rechnungssystem EasySmartek"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>Rechnungssystem EasySmartek</button><button data-t="belege_erpcorepro" data-titel="Rechnungssystem ErpCorePro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>Rechnungssystem ErpCorePro</button><div class="grp">Dokumente</div><button data-t="belege_einstellungen" data-titel="Belege · Einstellungen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M4 12h16M4 18h7"/><circle cx="17" cy="6" r="2"/><circle cx="14" cy="18" r="2"/></svg>Einstellungen</button><button data-t="belege_briefpapier" data-titel="Dokumentenbuilder1 · Briefpapier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h5"/></svg>Dokumentenbuilder1</button><button data-t="belege_dokumentenbuilder2" data-titel="Dokumentenbuilder2 · Belegvorlagen aus ErpCorePro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 12h3v3H9zM14 13h3M9 18h8"/></svg>Dokumentenbuilder2</button><div class="grp">Team</div><button data-t="team" data-titel="Team · Chat und Tickets">Team · Chat und Tickets</button><div class="grp">Unser Angebot</div><button type="button" data-t="unser_angebot" data-titel="Unser Angebot">Übersicht</button><button type="button" data-t="preise" data-titel="Preise">Preise</button><div class="grp">Planung &amp; Wirtschaftlichkeit</div><button type="button" data-t="preisstrategie" data-titel="Preisstrategie">Preisstrategie</button><button type="button" data-t="mandantenkosten" data-titel="Kosten pro Mandant / Gesamtkosten">Kosten pro Mandant</button><button type="button" data-t="werbeplanung" data-titel="Werbung und Budget">Werbung und Budget</button><button type="button" data-t="mandantengewinn" data-titel="Ergebnis vor Steuern je Mandant">Gewinn vor Steuern</button><button type="button" data-t="hostingplanung" data-titel="Hosting und Skalierung">Hosting und Skalierung</button><button type="button" data-t="schutzrechte" data-titel="Marken und Schutzrechte">Marken und Schutzrechte</button><div class="grp">Social Media</div><button type="button" data-t="soziale_medien" data-titel="Soziale Medien">Soziale Medien</button><div class="grp">Inhalte</div><button type="button" data-t="blog" data-titel="Blog">Blog</button><button type="button" data-t="aenderungen" data-titel="Änderungsprotokoll">Änderungsprotokoll</button></nav>
<div class="foot"><div>Softwarestand: <span id="release-date">30.11.2026</span></div><button type="button" class="themebtn" id="theme">Ansicht: automatisch</button><br>Daten: zuletzt hochgeladene CSV-Exporte, siehe Tab „Daten“. Jede Quelle lässt sich später durch die Amazon-API ersetzen.<br><br><a href="index.php?logout=1" style="color:#fff">Abmelden</a></div><button type="button" class="change-corner" data-t="aenderungen" data-titel="Änderungsprotokoll" aria-label="Änderungsprotokoll öffnen">Änderungen <small id="change-date">30.11.2026</small></button></aside>
<main>
<div class="top"><h1 id="pt">Umsatz</h1><div class="area-search"><label for="area-search-input">Bereiche suchen</label><input id="area-search-input" type="search" placeholder="Bereich suchen …" autocomplete="off" aria-controls="area-search-results" aria-describedby="area-search-status"><div id="area-search-results" class="area-search-results" hidden></div><span id="area-search-status" class="area-search-status" role="status" aria-live="polite"></span></div></div>

<section class="pane" id="p_seller_dashboard" hidden>
<div class="sub">Dein Amazon-Geschäft auf einen Blick – aus den zuletzt importierten Berichten.</div>
<div class="card"><div class="bar"><div><strong id="sd-period">Umsatzdaten werden geladen …</strong><div class="note">Nur vollständige, importierte Zeiträume; Auswahl unter Amazon → Umsatz.</div></div><button type="button" data-t="umsatz">Zeitraum auswählen</button><button type="button" data-t="daten">Daten importieren</button></div></div>
<div class="tiles" id="sd-tiles"></div>
<div class="row2"><div class="card"><h3>Heute zu prüfen</h3><div id="sd-actions"><p class="note">Bestands- und Umsatzberichte werden geladen …</p></div><p class="note">Bestandsreichweite ist eine Schätzung; nicht alle Artikel und externen Bestände sind enthalten.</p></div><div class="card"><h3>Ergebnis im Zeitraum</h3><div id="sd-breakdown"><p class="note">Noch keine Umsatzdaten vorhanden.</p></div><p class="note">Werte und Gewinn stammen aus dem Umsatzexport. Zusätzliche Kosten oder fehlende Einkaufspreise können das Ergebnis verändern.</p></div></div>
<div class="card"><h3>Umsatz nach Marktplatzangabe</h3><p class="note">Gruppiert nach der Marktplatzangabe im Umsatzexport; zusammengefasste Angaben bleiben zusammen.</p><div id="sd-market">Noch keine Umsatzdaten vorhanden.</div></div>
<div class="card"><h3>Produkte im Zeitraum</h3><p class="note">Suche, Sortierung und CSV-Export basieren auf dem ausgewählten Umsatzbericht.</p><div id="sd-products"><p class="note">Noch keine Umsatzdaten vorhanden. Lade unter „Daten“ einen Umsatzexport hoch.</p></div></div>
<div class="card"><h3>Weitere Bereiche</h3><p class="note">Erstattungsfälle, Auszahlungen, tägliche Gewinne und Marktplatzvergleiche benötigen passende Einzelberichte. Automatische Amazon-Aktionen sind ohne Verbindung nicht verfügbar.</p></div>
</section>

<section class="pane" id="p_rechnungsvergleich" hidden>
<div class="sub">Easybill und ErpCorePro nach Funktionen vergleichen. Stand: 28.11.2026.</div>
<div class="card"><h3>So liest du den Vergleich</h3><p>Easybill-Angaben basieren auf Herstellerinformationen. Bei ErpCorePro bedeutet „im Code vorhanden“, dass ein Baustein gefunden wurde; der Einsatz auf deinem Server ist damit noch nicht bestätigt. Der Funktionsumfang von Easybill kann vom gewählten Tarif abhängen.</p><p class="note">Funktionsvergleich ohne Verbindung zu Rechnungsdaten. Ein Abgleich einzelner Belege ist später mit eingerichteten Zugängen möglich.</p></div>
<div class="card"><h3>Funktionen im Überblick</h3><div class="tw" style="max-height:none"><table class="invoice-comparison"><thead><tr><th scope="col" class="l">Funktion</th><th scope="col" class="l">Easybill</th><th scope="col" class="l">ErpCorePro</th></tr></thead><tbody>
<tr><th scope="row" class="l">Rechnungen und Angebote</th><td class="l">Unterstützt</td><td class="l">Im Code vorhanden; Betrieb prüfen</td></tr>
<tr><th scope="row" class="l">Gutschriften und Stornos</th><td class="l">Unterstützt</td><td class="l">Korrekturwege im Code; Betrieb prüfen</td></tr>
<tr><th scope="row" class="l">Briefpapier und Layout</th><td class="l">Anpassbar; tarifabhängig</td><td class="l">Briefpapier-Editor als Teststand vorhanden</td></tr>
<tr><th scope="row" class="l">E-Rechnungen</th><td class="l">XRechnung und ZUGFeRD</td><td class="l">Bausteine im Code; Einsatz und Freigaben prüfen</td></tr>
<tr><th scope="row" class="l">Wiederkehrende Rechnungen</th><td class="l">Wiederkehrende Dokumente unterstützt</td><td class="l">Noch nicht nachgewiesen</td></tr>
<tr><th scope="row" class="l">Mahnungen</th><td class="l">Unterstützt</td><td class="l">Noch nicht nachgewiesen</td></tr>
<tr><th scope="row" class="l">Marktplätze und Shops</th><td class="l">Integrationen vorhanden; Verfügbarkeit prüfen</td><td class="l">Connectoren vorhanden; Rechnungsablauf prüfen</td></tr>
<tr><th scope="row" class="l">Spätere Datenanbindung</th><td class="l">REST-API verfügbar; noch nicht eingerichtet</td><td class="l">Belegwege im Code; Brücke noch nicht eingerichtet</td></tr>
</tbody></table></div><p class="note">„Noch nicht nachgewiesen“ ist keine Aussage, dass eine Funktion fehlt. Angaben vor einer Entscheidung am tatsächlich genutzten Konto und aktuellen ERP-Stand prüfen.</p></div>
<div class="card"><h3>Grundlagen</h3><ul><li><a href="https://www.easybill.de/produkte/easybill-invoice/" target="_blank" rel="noopener noreferrer">Easybill: Rechnungen und E-Rechnungen</a></li><li><a href="https://support.easybill.de/hc/de/articles/115005758865-Wiederkehrende-Dokumente-definieren" target="_blank" rel="noopener noreferrer">Easybill: wiederkehrende Dokumente</a></li><li><a href="https://www.easybill.de/preise/" target="_blank" rel="noopener noreferrer">Easybill: Pakete und Funktionen</a></li></ul><p class="note">ErpCorePro: abgeglichener Quellcode und Entwicklungsdokumentation vom November 2026. Aktuelle Produktivverfügbarkeit nicht geprüft.</p></div>
</section>
<section class="pane" id="p_umsatz"><div class="sub" id="u_per"></div>
<div class="bar" id="u_sel" style="margin:0 0 14px"></div>
<div class="tiles" id="u_tiles"></div>
<div class="row2"><div class="card"><h3>Woher kommt der Umsatz?</h3><div id="u_split"></div></div><div class="card"><h3>Verlustbringer</h3><div id="u_loss" style="font-size:16px"></div><div class="note">Der Filter „Nur Verlust“ in der Tabelle zeigt die SKUs.</div></div></div>
<div class="card"><h3>Verkäufe pro SKU</h3><div id="u_tab"></div></div></section>

<section class="pane" id="p_hinweise" hidden><div class="sub">Auswertung der zuletzt hochgeladenen Berichte. Datenstand und Zeitraum hängen vom jeweiligen Export ab.</div><div class="card"><h3>Tops und niedrige Umsätze</h3><div id="notice-period" class="note">Umsatzdaten werden geladen …</div><div class="row2"><div><h3>Top 5 nach Umsatz</h3><div id="notice-top"></div></div><div><h3>5 niedrigste Umsätze mit Verkauf</h3><div id="notice-low"></div></div></div><p class="note">Niedriger Umsatz bedeutet nicht automatisch Verlust oder schlechte Rentabilität. Der Zeitraum wird in Amazon → Umsatz ausgewählt.</p></div><div class="card"><h3>Reichweite unter 21 Tagen</h3><p class="note">Schätzung aus Bestand und Eingang geteilt durch durchschnittliche Verkäufe pro Tag; Prepcenter und Bestellungen sind nicht enthalten. Quelle und Stand siehe Vorschlag FBA und Daten.</p><div id="notice-stock">Bestandsdaten werden geladen …</div><p><button type="button" data-t="einsendungen">FBA-Vorschläge öffnen</button></p></div><div class="card"><h3>Weitere Hinweise</h3><p>Ladenhüter lassen sich mit dem vorhandenen FBA-Vorschlag nicht vollständig bestimmen: Artikel ohne Verkäufe werden dort herausgefiltert. Für BSR-Abstürze und Listing-Änderungen fehlen hier verlässliche historische Vergleichsdaten.</p></div></section>
<section class="pane" id="p_gebuehren" hidden><div id="f_zeit"></div><div class="tiles" id="f_tiles"></div>
<div class="row2"><div class="card"><h3>Größte Gebührenposten (netto)</h3><div id="f_top"></div></div><div class="card"><h3>Gebühren je Tag (netto)</h3><div id="f_day"></div></div></div>
<div class="card"><h3>Alle Posten</h3><div id="f_tab"></div></div></section>

<section class="pane" id="p_werbung" hidden><div id="a_zeit"></div>
<div class="sub">Der Zeitraum wirkt auf den Tagesverlauf und die Tabelle „Werbung je SKU“. Die Berichte für Kampagnen und Suchbegriffe enthalten kein Datum und zeigen immer den ganzen Export.</div><div class="tiles" id="a_tiles"></div>
<div class="row2"><div class="card"><h3>Ausgaben je Tag</h3><div id="a_day"></div></div><div class="card"><h3>Streuverlust</h3><div id="a_waste" style="font-size:16px"></div><div class="note">Der Filter „Ausgaben ohne Kauf“ in der Suchbegriff-Tabelle zeigt die Begriffe.</div></div></div>
<div class="card"><h3>Kampagnen</h3><div id="a_camp"></div></div><div class="card"><h3>Suchbegriffe</h3><div id="a_term"></div></div><div class="card"><h3>Beworbene SKUs</h3><div id="a_sku"></div></div></section>

<section class="pane" id="p_bestand" hidden><div class="tiles" id="b_tiles"></div><div class="card"><h3>Inventurliste</h3><div id="b_tab"></div></div></section>

<section class="pane" id="p_probleme" hidden><div class="tiles" id="p_tiles"></div>
<div class="card"><h3>Probleme je Artikel</h3><div class="note" id="p_sum" style="margin:0 0 10px"></div><div id="p_art"></div></div>
<div class="card"><h3>Alle Meldungen einzeln</h3><div id="p_tab"></div></div></section>

<section class="pane" id="p_einsendungen" hidden><h2 style="font-size:17px;margin:0 0 2px">Vorschlag FBA - Einsendungen</h2>
<div class="sub" id="src">Lade Daten …</div>
<div class="card"><h3>FBA-Etiketten</h3><p>Die FBA-Seite im neuen Tab öffnen.</p><a href="https://m2m-smartek.de/ERP/fba/" target="_blank" rel="noopener noreferrer">FBA-Seite öffnen ↗</a></div>

<div class="card"><div class="params">
<div><label>Lieferzeit bis FBA-Lager (Tage)</label><input type="number" id="lead" value="14" min="0"></div>
<div><label>Sicherheitspuffer (Tage)</label><input type="number" id="buf" value="28" min="0"></div>
<div><label>Verpackungseinheit (Stück)</label><input type="number" id="vpe" value="1" min="1"></div>
<div><label>Mindest-Einsendemenge (Stück)</label><input type="number" id="minq" value="1" min="1"></div>
<div><label>Überbestand ab Reichweite (Tage)</label><input type="number" id="over" value="120" min="1"></div>
</div>
<div class="note">Zielbestand = Ø-VK/Tag × (Lieferzeit + Puffer). Vorschlag = Zielbestand − Bestand − Eingang. Rot: Reichweite kürzer als die Lieferzeit (Lieferengpass droht). Gelb: Reichweite kürzer als Lieferzeit + Puffer.</div></div>

<div class="tiles">
<div class="tile"><b id="t1">–</b><span>rot: Engpass vor Lieferung</span></div>
<div class="tile"><b id="t2">–</b><span>gelb: unter Zielreichweite</span></div>
<div class="tile"><b id="t3">–</b><span>Stück vorgeschlagen</span></div>
<div class="tile"><b id="t4">–</b><span>EK-Wert der Einsendung</span></div>
<div class="tile"><b id="t6">–</b><span>beide / nur wir / nur Amazon</span></div>
<div class="tile"><b id="t5">–</b><span>Überbestand-Artikel</span></div>
</div>

<div class="bar">
<input type="search" id="q" placeholder="Suchen (Name, SKU, ASIN) …">
<select id="flt" style="padding:7px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)">
<option value="send">Unsere Vorschläge</option><option value="both">Beide empfehlen</option><option value="onlyus">Nur wir empfehlen</option><option value="onlyam">Nur Amazon empfiehlt</option><option value="all">Alle Artikel</option><option value="over">Nur Überbestand</option></select>
<label class="btn" style="margin:0">Neuen CSV-Export laden<input type="file" id="file" accept=".csv,text/csv" hidden></label>
<label class="btn" style="margin:0">Amazon-Restock-CSV laden<input type="file" id="file2" accept=".csv,.txt,.tmp" hidden></label><button class="pri" id="copy">Vorschläge kopieren (Excel)</button><button id="dl">CSV herunterladen</button><span id="msg" class="note" style="margin:0"></span>
</div>
<div class="tw"><table><thead><tr id="head"></tr></thead><tbody id="body"></tbody></table></div>
<div class="note">Nur Artikel mit Ø-VK/Tag &gt; 0. Lieferzeit 14 und Häufigkeit 28 Tage entsprechen den Planungseinstellungen bei Amazon. Prepcenter und „Bestellt“ werden nicht berücksichtigt. „Amazon empfiehlt“ ist die Summe über alle SKUs einer ASIN. Alle Daten bleiben im Browser.</div>
</section>
<section class="pane" id="p_ebay_umsatz" hidden>
<div class="sub" id="eu_sub"></div><div id="eu_zeit"></div>
<div class="tiles" id="eu_tiles"></div>
<div class="row2"><div class="card"><h3>Umsatz je Tag</h3><div id="eu_day"></div></div><div class="card"><h3>Anteil über Anzeigen</h3><div id="eu_ads"></div></div></div>
<div class="card"><h3>Verkäufe je Artikel</h3><div id="eu_tab"></div></div></section>

<section class="pane" id="p_ebay_gebuehren" hidden>
<div class="sub" id="ef_sub"></div><div id="ef_zeit"></div>
<div class="tiles" id="ef_tiles"></div>
<div class="row2"><div class="card"><h3>Größte Gebührenposten</h3><div id="ef_top"></div></div><div class="card"><h3>Gebühren je Tag</h3><div id="ef_day"></div></div></div>
<div class="card"><h3>Alle Posten</h3><div id="ef_tab"></div></div></section>

<section class="pane" id="p_ebay_werbung" hidden>
<div class="sub" id="ew_sub"></div>
<div class="tiles" id="ew_tiles"></div>
<div class="row2"><div class="card"><h3>Ausgaben je Kampagne</h3><div id="ew_bars"></div></div><div class="card"><h3>Streuverlust</h3><div id="ew_waste"></div></div></div>
<div class="card"><h3>Kampagnen</h3><div id="ew_camp"></div></div>
<div class="card"><h3>Beworbene Angebote</h3><div id="ew_list"></div></div>
<div class="card"><h3>Keywords</h3><div id="ew_kw"></div></div>
<div class="card"><h3>Suchanfragen der Käufer</h3><div id="ew_term"></div></div></section>

<section class="pane" id="p_ebay_angebote" hidden>
<div class="sub" id="ea_sub"></div>
<div class="tiles" id="ea_tiles"></div>
<div class="card"><h3>Aktive Angebote</h3><div id="ea_tab"></div></div></section>

<section class="pane" id="p_schlauchkalkulation" hidden><div class="card"><h3>Kalkulation für Eigenproduktion Schläuche</h3><p>Schlauchsets und Komponenten kalkulieren.</p><p><a href="https://smartek-set-kalkulator-nov26.atomictunes.chatgpt.site/" target="_blank" rel="noopener noreferrer">Kalkulation im eigenen Tab öffnen ↗</a></p><p class="note">Die Kalkulation speichert ihre Daten lokal im jeweiligen Browser. Bitte regelmäßig eine Sicherung exportieren.</p></div></section>
<section class="pane" id="p_kalkulator" hidden><div class="sub">Produktkalkulator für Verkaufspreis, Einkauf und Marge. Läuft hinter derselben Anmeldung. Für den Artikelabruf aus ERP Core Pro meldest du dich im Kalkulator unter „ERP-Verbindung“ zusätzlich mit deinem ERP-Konto an. <a href="kalk/index.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe id="kalkframe" title="Produktkalkulator" data-src="kalk/index.php?embed=1&amp;v=20261127-3"></iframe></section>
<section class="pane" id="p_shopify_dieballerei" hidden><div class="sub">Umsätze und Bestellungen von dieballerei.de direkt aus Shopify.</div><div class="bar"><label for="shopify-period">Zeitraum</label><select class="sel" id="shopify-period"><option value="7">7 Tage</option><option value="30">30 Tage</option><option value="90">90 Tage</option></select></div><p class="note" id="shopify-status" role="status" aria-live="polite">Shopify-Daten werden beim Öffnen geladen.</p><div class="tiles" id="shopify-tiles"></div></section>
<section class="pane" id="p_belege_einstellungen" hidden><div class="sub">Einstellungen für Belege mit Geltungsbereich und Herkunft. <a href="belege/einstellungen.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe class="belegeframe" title="Belege · Einstellungen" data-src="belege/einstellungen.php"></iframe></section>
<section class="pane" id="p_belege_rechnungen" hidden><div class="sub">Rechnungsprogramm als Testansicht mit erfundenen Daten, bis die easybill-API angebunden ist. <a href="rechnungen/index.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe class="belegeframe" title="Rechnungssystem EasySmartek" data-src="rechnungen/index.php"></iframe></section>
<section class="pane" id="p_belege_erpcorepro" hidden><div class="sub">Unser eigenes ERP mit Rechnungsmodul. <a href="erpcorepro/index.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe class="belegeframe" title="Rechnungssystem ErpCorePro" data-src="erpcorepro/index.php"></iframe></section>
<section class="pane" id="p_belege_briefpapier" hidden><div class="sub">Briefpapier je Marke mit Editor und Vorschau vor dem Speichern. <a href="belege/briefpapier.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe class="belegeframe" title="Dokumentenbuilder1" data-src="belege/briefpapier.php"></iframe></section>
<section class="pane" id="p_belege_dokumentenbuilder2" hidden><div class="sub">Belegvorlagen mit anpassbarem Layout aus ErpCorePro, mit PDF-Vorschau (Testdaten). <a href="belege/dokumentenbuilder2.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></div><iframe class="belegeframe" title="Dokumentenbuilder2" data-src="belege/dokumentenbuilder2.php"></iframe></section>
<section class="pane team-workspace" id="p_team" hidden>
<input type="hidden" id="team-session" value="<?= htmlspecialchars($_SESSION['up'], ENT_QUOTES, 'UTF-8') ?>">
<div class="team-intro"><div><div class="team-kicker">GEMEINSAM ARBEITEN</div><h2>Euer Arbeitsplatz</h2><p>Aufgaben im Blick behalten und kurze Nachrichten austauschen.</p></div><div class="team-identity"><span class="team-identity-dot"></span> Gemeinsamer Zugang<small>Persönliche Mitarbeiterkonten folgen später.</small></div></div>
<div class="team-summary" aria-label="Ticketübersicht"><div><span>Offen</span><strong id="team-count-open">–</strong></div><div><span>In Bearbeitung</span><strong id="team-count-progress">–</strong></div><div><span>Erledigt</span><strong id="team-count-done">–</strong></div><div class="team-summary-last"><span>Team-Chat</span><strong id="team-count-messages">–</strong></div></div>
<div class="team-statusbar"><div><button type="button" id="team-reload" class="team-quiet">↻ Aktualisieren</button><button type="button" id="team-retry" hidden>Offenen Vorgang klären</button></div><span id="team-feedback" role="status" aria-live="polite" class="team-notice"></span></div>
<div class="team-grid"><section class="team-panel"><header class="team-panel-head"><div><span class="team-section-label">ARBEITSÜBERSICHT</span><h3>Team-Tickets</h3><p>Von der Idee bis zur Erledigung.</p></div><button type="button" class="team-new" id="team-new">+ Neues Ticket</button></header>
<form id="team-ticket-form" class="team-compose team-ticket-form" hidden><h4>Neues Ticket</h4><label class="team-field">Aufgabe<input id="team-title" maxlength="150" required placeholder="Was muss erledigt werden?"></label><label class="team-field">Beschreibung<textarea id="team-description" maxlength="2000" placeholder="Weitere Details ergänzen …"></textarea></label><div class="team-form-row"><label class="team-field">Priorität<select id="team-priority"><option value="normal">Normal</option><option value="hoch">Hoch</option><option value="niedrig">Niedrig</option></select></label><label class="team-field">Fällig am <span class="team-optional">optional</span><input type="date" id="team-due"></label></div><div class="team-form-actions"><button class="pri" type="submit">Ticket erstellen</button><button type="button" class="team-quiet" id="team-cancel">Abbrechen</button></div></form>
<div class="team-filterbar"><label class="team-search"><span class="team-sr">Tickets durchsuchen</span><input type="search" id="team-search" placeholder="Tickets durchsuchen …"></label><label><span class="team-sr">Status filtern</span><select id="team-filter"><option value="aktiv">Aktive Tickets</option><option value="alle">Alle Tickets</option><option value="offen">Offen</option><option value="in_bearbeitung">In Bearbeitung</option><option value="erledigt">Erledigt</option></select></label></div><div id="team-tickets" class="team-list" aria-live="polite"></div><p class="team-footnote" id="team-ticket-foot"></p></section>
<section class="team-panel team-chat"><header class="team-panel-head"><div><span class="team-section-label">AUSTAUSCH</span><h3>Team-Chat</h3><p>Alles Wichtige an einem Ort.</p></div><span class="team-chat-badge">TEAM</span></header><div class="team-chat-note">Mit dem gemeinsamen Zugang sind alle Einträge für alle angemeldeten Personen sichtbar.</div><div id="team-messages" class="team-list team-messages" aria-live="polite"></div><form id="team-message-form" class="team-message-form"><label class="team-field"><span class="team-sr">Nachricht</span><textarea id="team-message" maxlength="2000" required placeholder="Nachricht an das Team schreiben …"></textarea></label><div class="team-message-actions"><span>Bis zu 2.000 Zeichen</span><button class="pri" type="submit">Senden <span aria-hidden="true">↗</span></button></div></form><p class="team-footnote" id="team-message-foot"></p></section></div></section>
<section class="pane" id="p_daten" hidden>
<div class="sub">Neue CSV-Exporte aus simventory und Seller Central hier ablegen. Die Dateien werden an der Kopfzeile erkannt und ersetzen die jeweiligen Daten. Die Umwandlung läuft in deinem Browser, auf dem Server landen nur die fertigen Daten.</div>
<div class="card"><h3>CSV-Dateien hochladen</h3>
<label class="drop" id="dz" for="dfiles"><b>Dateien hierher ziehen</b><span>oder klicken zum Auswählen. Mehrere Dateien gleichzeitig sind möglich.</span></label>
<input type="file" id="dfiles" accept=".csv,.tmp,.txt,text/csv" multiple hidden>
<div id="dlist" class="dlist"></div>
<div class="bar" style="margin-top:12px"><button class="pri" id="dgo" disabled>Hochladen und aktualisieren</button><button id="dclr" hidden>Auswahl leeren</button><span class="note" id="dmsg" style="margin:0"></span></div>
</div>
<div class="card"><h3>Stand der Daten</h3><div class="tw"><table id="dstate"><thead><tr><th class="l">Datensatz</th><th class="l">Quelle</th><th>Zeilen</th><th class="l">Zuletzt aktualisiert</th></tr></thead><tbody></tbody></table></div>
<div class="note">Für die Einsendungen zusammen hochladen: simventory-Produktexport und Amazon-Restock-Bericht. Wird nur einer von beiden geladen, nutzt die Seite für den anderen den zuletzt gespeicherten Stand.</div></div>
</section>
<section class="pane" id="p_soziale_medien" hidden><p class="sub">Übersicht der geplanten Social-Media-Auftritte. Name und Account müssen noch erstellt werden.</p><div class="card"><h3>Plattformen</h3><div class="tw"><table><thead><tr><th class="l" scope="col">Plattform</th><th class="l" scope="col">Name</th><th class="l" scope="col">Account</th></tr></thead><tbody><tr><th scope="row" class="l">Instagram</th><td class="l">Noch zu erstellen</td><td class="l">Noch zu erstellen</td></tr><tr><th scope="row" class="l">Facebook</th><td class="l">Noch zu erstellen</td><td class="l">Noch zu erstellen</td></tr><tr><th scope="row" class="l">X</th><td class="l">Noch zu erstellen</td><td class="l">Noch zu erstellen</td></tr><tr><th scope="row" class="l">LinkedIn</th><td class="l">Noch zu erstellen</td><td class="l">Noch zu erstellen</td></tr><tr><th scope="row" class="l">YouTube</th><td class="l">Noch zu erstellen</td><td class="l">Noch zu erstellen</td></tr></tbody></table></div></div></section>
<section class="pane" id="p_blog" hidden><iframe class="belegeframe" title="Entwicklungsblog" data-src="blog.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_aenderungen" hidden><p class="sub">Veröffentlichte Änderungen an Smartekventory.</p><p id="updates-preview" class="note" hidden>Lokale Vorschau: Diese Fassung wird vor der Veröffentlichung geprüft.</p><div id="updates-list"></div><div class="card updates-status"><h3>Als Nächstes vorgesehen</h3><p>Shopify „Dieballerei“: Umsatz, Gebühren, Werbung soweit verfügbar, Produkte/Bestand und Kalkulation. Die Datenquellen werden vor der Anbindung geprüft.</p></div></section>
<section class="pane" id="p_preise" hidden><iframe class="belegeframe" title="Preise" data-src="preise.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_mandantengewinn" hidden><iframe class="belegeframe" title="Ergebnis vor Steuern je Mandant" data-src="mandantengewinn.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_schutzrechte" hidden><iframe class="belegeframe" title="Marken und Schutzrechte" data-src="schutzrechte.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_hostingplanung" hidden><iframe class="belegeframe" title="Hosting und Skalierung" data-src="hostingplanung.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_werbeplanung" hidden><iframe class="belegeframe" title="Werbung und Budget" data-src="werbeplanung.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_mandantenkosten" hidden><iframe class="belegeframe" title="Kosten pro Mandant und Gesamtkosten" data-src="mandantenkosten.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_preisstrategie" hidden><iframe class="belegeframe" title="Preisstrategie" data-src="preisstrategie.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
<section class="pane" id="p_unser_angebot" hidden><iframe class="belegeframe" title="Unser Angebot" data-src="angebot.php" style="width:100%;height:calc(100vh - 150px);min-height:700px;border:0"></iframe></section>
</main></div>

<script src="convert.js"></script>
<script type="module" src="updates.js?v=20261130-4"></script>
<script src="amazon-periods.js?v=20261127-1"></script>
<script>
function dIso(s){return String(s).split('-').reverse().join('.')}
function noticeRows(id, rows, cells) { const host=document.getElementById(id); host.replaceChildren(); if (!rows.length) { host.textContent='Keine passenden Daten vorhanden.'; return; } const table=document.createElement('table'); rows.forEach(row=>{const tr=document.createElement('tr'); cells(row).forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.appendChild(td)});table.appendChild(tr)});host.appendChild(table); }
function renderAlertsSales(k, rows) { const eligible=rows.filter(r=>Number(r.einheiten)>0 && Number.isFinite(Number(r.umsatz))); document.getElementById('notice-period').textContent='Zeitraum '+dIso(k.start)+' bis '+dIso(k.ende)+' · Quelle: '+(k.quelle||'Umsatzexport'); const format=r=>[r.titel||r.sku||'–',r.sku||'–',Number(r.umsatz).toLocaleString('de-DE',{style:'currency',currency:'EUR'}),String(r.einheiten)+' Stk.']; noticeRows('notice-top',[...eligible].sort((a,b)=>b.umsatz-a.umsatz).slice(0,5),format); noticeRows('notice-low',[...eligible].sort((a,b)=>a.umsatz-b.umsatz).slice(0,5),format); }
function renderAlertsStock() { const rows=D.filter(d=>d.vk>0 && Number.isFinite(d.reich) && d.reich<21).sort((a,b)=>a.reich-b.reich); noticeRows('notice-stock',rows.map(d=>d),d=>[d.name||'–',d.sku||'–',Math.floor(d.reich)+' Tage',String(d.bestand)+' Bestand',String(d.eingang)+' Eingang']); }
function renderDashboardStock(){ const h=document.getElementById('sd-stock'); if(h) h.textContent=D.filter(d=>d.vk>0 && Number.isFinite(d.reich) && d.reich<21).length+' Artikel mit weniger als 21 Tagen Reichweite'; }
function smkCSV(name,header,rows){
  const esc=v=>{if(v==null)return'';if(typeof v=='number')return (Number.isFinite(v)?String(Math.round(v*1e4)/1e4):'').replace('.',',');const t=String(v);return /[";\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
  const txt='\uFEFF'+[header.join(';')].concat(rows.map(r=>r.map(esc).join(';'))).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'}));
  a.download=name+'_'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},0);
}
const COLS=[['status','Status','l'],['name','Artikel','l n'],['send','Einsenden (Stück)'],['reich','Reichweite (Tage)'],['bestand','Bestand'],['eingang','Eingang'],['vk','Ø VK/Tag'],['ziel','Zielbestand'],['sku','SKU','l'],['wert','EK-Wert €'],['avail','Amazon verfügbar'],['inb','Amazon Inbound'],['rec','Amazon empfiehlt'],['diff','Differenz'],['lager','Lagerkosten']];
let SIM=[],AMZ={},D=[],sortKey='send',sortDir=-1,view=[];
const $=id=>document.getElementById(id),fmt=(x,d=0)=>x.toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:d});
function num(s){s=(s||'').trim();if(!s)return 0;if(/^\d{1,3}(\.\d{3})+$/.test(s))return +s.replace(/\./g,'');return +s.replace(',','.')||0}
function parseCSV(t){t=t.replace(/^﻿/,'');const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==';'){r.push(f);f=''}else if(c=='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows}
function fromCSV(t){const R=parseCSV(t),h=R[0],ix=n=>h.indexOf(n);const need=['Name','ASIN','SKU','EK','Turnover','Bestand','Eingang'];for(const n of need)if(ix(n)<0)throw new Error('Spalte fehlt: '+n);
return R.slice(1).filter(r=>r.length>5&&num(r[ix('Turnover')])>0).map(r=>({name:r[ix('Name')].slice(0,90),asin:r[ix('ASIN')],sku:r[ix('SKU')],ek:num(r[ix('EK')]),vk:num(r[ix('Turnover')]),bestand:num(r[ix('Bestand')]),eingang:num(r[ix('Eingang')]),lager:num(r[ix('Lagerkosten')])}))}
function build(){const seen=new Set();D=SIM.map(d=>{seen.add(d.asin);const a=AMZ[d.asin];return Object.assign({},d,{avail:a?a.avail:null,inb:a?a.inb:null,rec:a?a.rec:null,alert:a?a.alert:''})});
Object.values(AMZ).forEach(a=>{if(!seen.has(a.asin)&&a.rec>0)D.push({name:a.name,asin:a.asin,sku:a.sku,ek:a.ek||0,vk:a.u30/30,bestand:a.avail,eingang:a.inb,lager:0,avail:a.avail,inb:a.inb,rec:a.rec,alert:a.alert,amzonly:true})});calc()}
function calc(){const lead=+$('lead').value||0,buf=+$('buf').value||0,vpe=Math.max(1,+$('vpe').value||1),minq=Math.max(1,+$('minq').value||1),over=+$('over').value||120;
D.forEach(d=>{d.reich=d.vk>0?(d.bestand+d.eingang)/d.vk:9999;d.ziel=Math.ceil(d.vk*(lead+buf));let n=d.ziel-d.bestand-d.eingang;n=n>0?Math.ceil(n/vpe)*vpe:0;if(n&&n<minq)n=Math.ceil(minq/vpe)*vpe;d.send=n;d.wert=n*d.ek;
d.diff=d.rec==null?null:d.send-d.rec;d.status=d.vk<=0?'g':d.reich<lead?'r':d.reich<lead+buf?'y':d.reich>over?'o':'g'});
const s=D.filter(d=>d.send>0);$('t6').textContent=D.filter(d=>d.send>0&&d.rec>0).length+' / '+D.filter(d=>d.send>0&&!(d.rec>0)).length+' / '+D.filter(d=>!(d.send>0)&&d.rec>0).length;$('t1').textContent=D.filter(d=>d.status=='r').length;$('t2').textContent=D.filter(d=>d.status=='y').length;$('t3').textContent=fmt(s.reduce((a,d)=>a+d.send,0));$('t4').textContent=fmt(s.reduce((a,d)=>a+d.wert,0))+' €';$('t5').textContent=D.filter(d=>d.status=='o').length;render();renderAlertsStock();renderDashboardStock()}
function render(){const q=$('q').value.toLowerCase(),f=$('flt').value;
view=D.filter(d=>(f=='all'||(f=='send'&&d.send>0)||(f=='both'&&d.send>0&&d.rec>0)||(f=='onlyus'&&d.send>0&&!(d.rec>0))||(f=='onlyam'&&!(d.send>0)&&d.rec>0)||(f=='over'&&d.status=='o'))&&(!q||(d.name+d.sku+d.asin).toLowerCase().includes(q)));
const rank={r:0,y:1,g:2,o:3};view.sort((a,b)=>{const x=sortKey=='status'?rank[a.status]:a[sortKey],y=sortKey=='status'?rank[b.status]:b[sortKey];return(typeof x=='string'?x.localeCompare(y):x-y)*sortDir});
$('head').innerHTML=COLS.map(c=>`<th class="${c[2]||''}" data-k="${c[0]}">${c[1]}${sortKey==c[0]?(sortDir>0?' ▲':' ▼'):''}</th>`).join('');
const L={r:['p-r','Dringend'],y:['p-y','Bald'],g:['p-g','OK'],o:['p-o','Überbestand']};
$('body').innerHTML=view.map(d=>`<tr><td class="l"><span class="pill ${L[d.status][0]}">${L[d.status][1]}</span></td><td class="l n" title="${esc(d.name)}">${d.asin?`<a href="https://www.amazon.de/dp/${encodeURIComponent(d.asin)}" target="_blank" rel="noopener">${esc(d.name)}</a>`:esc(d.name)}</td><td class="v">${d.send?fmt(d.send):'–'}</td><td>${fmt(d.reich,0)}</td><td>${fmt(d.bestand)}</td><td>${fmt(d.eingang)}</td><td>${fmt(d.vk,2)}</td><td>${fmt(d.ziel)}</td><td class="l">${esc(d.sku)}</td><td>${d.send?fmt(d.wert,2):'–'}</td><td>${d.avail==null?'':fmt(d.avail)}</td><td>${d.inb==null?'':fmt(d.inb)}</td><td class="v">${d.rec==null?'':d.rec?fmt(d.rec):'–'}</td><td>${d.diff==null?'':(d.diff>0?'+':'')+fmt(d.diff)}</td><td>${d.lager?fmt(d.lager,2)+' €':''}</td></tr>`).join('')||'<tr><td class="l" colspan="15">Keine Treffer</td></tr>'}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
$('head').addEventListener('click',e=>{const k=e.target.closest('th')?.dataset.k;if(!k)return;if(sortKey==k)sortDir*=-1;else{sortKey=k;sortDir=(k=='reich'||k=='status'||k=='name'||k=='sku')?1:-1}render()});
const PAR=['lead','buf','vpe','minq','over'];
try{const sv=JSON.parse(localStorage.getItem('smk_params')||'{}');PAR.forEach(i=>{if(sv[i]!=null&&sv[i]!=='')$(i).value=sv[i]})}catch(e){}
function savePar(){try{const o={};PAR.forEach(i=>o[i]=$(i).value);localStorage.setItem('smk_params',JSON.stringify(o))}catch(e){}}
$('dl').addEventListener('click',()=>smkCSV('einsendungen',COLS.map(c=>c[1]),view.map(d=>COLS.map(c=>c[0]=='status'?({r:'Dringend',y:'Bald',g:'OK',o:'Überbestand'})[d.status]:d[c[0]]))));
PAR.forEach(i=>$(i).addEventListener('input',()=>{savePar();calc()}));$('q').addEventListener('input',render);$('flt').addEventListener('change',render);
$('file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{SIM=fromCSV(await f.text());$('src').textContent='Quelle: '+f.name+' · '+SIM.length+' Artikel mit Verkäufen';build()}catch(x){$('msg').textContent=x.message}});
function fromAmz(t){const R=parseCSV2(t),h=R[0],ix=n=>h.indexOf(n);for(const n of ['ASIN','Merchant SKU','Available','Inbound','Recommended replenishment qty'])if(ix(n)<0)throw new Error('Spalte fehlt: '+n);const M={};
R.slice(1).filter(r=>r.length>10).forEach(r=>{const k=r[ix('ASIN')],o=M[k]||(M[k]={asin:k,name:r[ix('Product Name')].slice(0,90),sku:r[ix('Merchant SKU')],u30:0,avail:0,inb:0,tot:0,rec:0,alert:'',ek:0});o.u30+=+r[ix('Units Sold Last 30 Days')]||0;o.avail+=+r[ix('Available')]||0;o.inb+=+r[ix('Inbound')]||0;o.tot+=+r[ix('Total Units')]||0;o.rec+=+r[ix('Recommended replenishment qty')]||0;const al=r[ix('Alert')];if(al=='out_of_stock'||(al=='low_stock'&&o.alert!='out_of_stock'))o.alert=al});return M}
function parseCSV2(t){t=t.replace(/^\uFEFF/,'');const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==','){r.push(f);f=''}else if(c=='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows}
$('file2').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{AMZ=fromAmz(await f.text());$('msg').textContent='Amazon-Bericht geladen: '+Object.keys(AMZ).length+' ASINs';build()}catch(x){$('msg').textContent=x.message}});
$('copy').addEventListener('click',async()=>{const rows=D.filter(d=>d.send>0).sort((a,b)=>a.reich-b.reich);const t=['SKU\tASIN\tName\tBestand\tEingang\tReichweite\tEinsenden\tAmazon empfiehlt'].concat(rows.map(d=>[d.sku,d.asin,d.name,d.bestand,d.eingang,Math.round(d.reich),d.send,d.rec==null?'':d.rec].join('\t'))).join('\n');
try{await navigator.clipboard.writeText(t);$('msg').textContent=rows.length+' Zeilen kopiert – in Excel einfügen'}catch(x){$('msg').textContent='Kopieren nicht erlaubt'}});
Promise.all([fetch('data/sim.php').then(r=>r.text()),fetch('data/amz.php').then(r=>r.text())]).then(([a,b])=>{SIM=a.trim().split('\n').map(l=>JSON.parse(l));b.trim().split('\n').forEach(l=>{const o=JSON.parse(l);AMZ[o.asin]=o});$('src').textContent='simventory-Export ('+SIM.length+' Artikel mit Verkäufen) und Amazon-Restock-Bericht, Stand siehe Tab „Daten“';build()}).catch(()=>{$('src').textContent='Bitte CSV-Exporte laden.'});
</script>
<script>(function(){
const L=(n,d=0)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:d});
const EUR=(n,d=0)=>L(n,d)+' €';const PCT=n=>L(n*100,1)+' %';
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const get=u=>fetch(u).then(r=>r.json());
const sum=(a,k)=>a.reduce((s,x)=>s+(+x[k]||0),0);
const tile=(v,l,cls='',hl)=>`<div class="tile${hl?' hl':''}"><b class="${cls}">${v}</b><span>${l}</span></div>`;
const sign=n=>n<0?'neg':n>0?'pos':'';
const TNAME={u_tab:'umsatz_je_sku',f_tab:'gebuehren',a_camp:'kampagnen',a_term:'suchbegriffe',a_sku:'werbung_je_sku',b_tab:'bestand',p_tab:'listing_probleme',p_art:'probleme_je_artikel',eu_tab:'ebay_umsatz_je_artikel',ef_tab:'ebay_gebuehren',ew_camp:'ebay_kampagnen',ew_list:'ebay_beworbene_angebote',ew_kw:'ebay_keywords',ew_term:'ebay_suchanfragen',ea_tab:'ebay_angebote'};
const az=(txt,asin)=>asin?`<a href="https://www.amazon.de/dp/${encodeURIComponent(asin)}" target="_blank" rel="noopener">${E(txt)}</a>`:E(txt);
function table(host,cols,rows,o={}){
  o=Object.assign({sort:cols[0].k,dir:-1,search:[],filters:[],max:400},o);
  host.innerHTML=`<div class="bar"><input type="search" placeholder="Suchen …" style="display:${o.search.length?'block':'none'}">${o.filters.length?'<select class="sel">'+o.filters.map((f,i)=>`<option value="${i}">${f.label}</option>`).join('')+'</select>':''}<button class="exp" type="button" title="Angezeigte Zeilen als CSV für Excel">CSV</button><span class="note cnt" style="margin:0"></span></div><div class="tw"><table><thead><tr></tr></thead><tbody></tbody></table></div>`;
  const q=host.querySelector('input'),sel=host.querySelector('select'),th=host.querySelector('tr'),tb=host.querySelector('tbody'),cnt=host.querySelector('.cnt');
  let cur=rows;
  host.querySelector('.exp').addEventListener('click',()=>smkCSV(TNAME[host.id]||'tabelle',cols.map(c=>c.l),cur.map(r=>cols.map(c=>r[c.k]))));
  // Stufenweise nachladen: 100.000 Zeilen am Stueck würden den Browser einfrieren.
  // Der CSV-Knopf exportiert immer alle gefilterten Zeilen, nicht nur die angezeigten.
  cnt.addEventListener('click',e=>{if(e.target.closest('.more')){o.max=Math.min(o.max*25,20000);draw()}});
  function draw(){
    const t=(q.value||'').toLowerCase(),f=o.filters[sel?+sel.value:0];
    let v=rows.filter(r=>(!f||f.fn(r))&&(!t||o.search.some(k=>String(r[k]).toLowerCase().includes(t))));
    const c=cols.find(c=>c.k==o.sort);v.sort((a,b)=>{const x=a[o.sort],y=b[o.sort];return(typeof x=='string'?String(x).localeCompare(y):(x||0)-(y||0))*o.dir});
    th.innerHTML=cols.map(c=>`<th class="${c.t?'l':''}" data-k="${c.k}">${c.l}${o.sort==c.k?(o.dir>0?' ▲':' ▼'):''}</th>`).join('');
    const mx={};cols.forEach(c=>{if(c.bar)mx[c.k]=Math.max(...v.map(r=>Math.abs(r[c.k]||0)),1)});
    const bg=(c,r)=>{if(!c.bar)return'';const x=r[c.k]||0,p=Math.min(100,Math.abs(x)/mx[c.k]*100),col=x<0?'var(--red)':c.bar=='div'?'var(--grn)':'var(--acc)';return` style="background:linear-gradient(to left,color-mix(in srgb,${col} 20%,transparent) ${p}%,transparent ${p}%)"`};
    tb.innerHTML=v.slice(0,o.max).map(r=>'<tr>'+cols.map(c=>`<td${bg(c,r)}${c.w?' title="'+E(r[c.k]??'')+'"':''} class="${c.t?'l '+(c.w?'n':''):''} ${c.s?sign(r[c.k]):''}">${c.f?c.f(r[c.k],r):E(r[c.k]??'')}</td>`).join('')+'</tr>').join('')||'<tr><td class="l" colspan="'+cols.length+'">Keine Treffer</td></tr>';
    cur=v;cnt.innerHTML=L(v.length)+' Zeilen'+(v.length>o.max?' · erste '+L(o.max)+' angezeigt'+(o.max<20000?' · <button type="button" class="lnk more">mehr anzeigen</button>':' · vollständig im CSV'):'');
  }
  th.addEventListener('click',e=>{const k=e.target.closest('th')?.dataset.k;if(!k)return;if(o.sort==k)o.dir*=-1;else{o.sort=k;o.dir=cols.find(c=>c.k==k).t?1:-1}draw()});
  q.addEventListener('input',draw);if(sel)sel.addEventListener('change',draw);draw();
}
function bars(host,items,fmt=EUR){const m=Math.max(...items.map(i=>Math.abs(i.v)),1);host.innerHTML=items.map(i=>`<div class="br"><span class="bl" title="${E(i.l)}">${E(i.l)}</span><span class="bt"><i style="width:${Math.abs(i.v)/m*100}%;background:${i.c||'var(--acc)'}"></i></span><span class="bv">${fmt(i.v)}</span></div>`).join('')}
function stack(host,items){const t=items.reduce((s,i)=>s+i.v,0)||1;host.innerHTML='<div class="stack">'+items.map(i=>`<i style="width:${i.v/t*100}%;background:${i.c}" title="${E(i.l)}"></i>`).join('')+'</div><div class="legend">'+items.map(i=>`<div><span class="dot" style="background:${i.c}"></span><b>${EUR(i.v)}</b><span>${E(i.l)} · ${PCT(i.v/t)}</span></div>`).join('')+'</div>'}
function cols(host,items,fmt=EUR){
  const m=Math.max(...items.map(i=>Math.abs(i.v)),1);
  // Bei vielen Säulen Werte ausblenden und nur jede n-te Beschriftung zeigen, sonst überlappt es
  const viele=items.length>14, jede=items.length>22?4:(items.length>14?2:1);
  host.innerHTML='<div class="cols'+(viele?' eng':'')+'">'+items.map((i,n)=>`<div class="cl" title="${E(i.l)}: ${fmt(i.v)}">${viele?'':`<span class="cv">${fmt(i.v)}</span>`}<i style="height:${Math.abs(i.v)/m*100}px;background:${i.c||'var(--acc)'}"></i><span class="cd">${n%jede===0?E(i.l):''}</span></div>`).join('')+'</div>'
}

// ---- Tabs
const LAZY={};
const tabs=document.querySelectorAll('button[data-t]');
function show(id){const bt=document.querySelector('button[data-t="'+id+'"]');if(bt)document.getElementById('pt').textContent=bt.dataset.titel||bt.textContent.trim();tabs.forEach(b=>b.classList.toggle('on',b.dataset.t==id));document.querySelectorAll('.pane').forEach(p=>p.hidden=p.id!='p_'+id);try{history.replaceState(null,'','#'+id)}catch(e){}
 if(id=='schlauchkalkulation'){const f=document.getElementById('schlauchframe');if(f&&!f.src)f.src=f.dataset.src}
 if(id=='kalkulator'){const f=document.getElementById('kalkframe');if(f&&!f.src)f.src=f.dataset.src}
 if(id.startsWith('belege_')||id==='unser_angebot'||id==='preisstrategie'||id==='mandantenkosten'||id==='werbeplanung'||id==='hostingplanung'||id==='schutzrechte'||id==='blog'||id==='mandantengewinn'||id==='preise'){const f=document.querySelector('#p_'+id+' iframe');if(f&&!f.src)f.src=f.dataset.src}
 if(LAZY[id]){const f=LAZY[id];delete LAZY[id];f()}}
tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.t)));
const areaSearch=document.getElementById('area-search-input');
const areaResults=document.getElementById('area-search-results');
const areaStatus=document.getElementById('area-search-status');
function renderAreaSearch(){
 const query=areaSearch.value.trim().toLocaleLowerCase('de');
 areaResults.replaceChildren();
 if(!query){areaResults.hidden=true;areaStatus.textContent='';return;}
 const matches=Array.from(tabs).filter(button=>(button.dataset.titel||button.textContent).toLocaleLowerCase('de').includes(query));
 for(const button of matches){
  const result=document.createElement('button');result.type='button';result.textContent=button.dataset.titel||button.textContent.trim();
  result.addEventListener('click',()=>{show(button.dataset.t);areaSearch.value='';areaResults.hidden=true;areaStatus.textContent='';});
  areaResults.append(result);
 }
 areaResults.hidden=!matches.length;
 areaStatus.textContent=matches.length?`${matches.length} ${matches.length===1?'Bereich gefunden':'Bereiche gefunden'}`:'Kein Bereich gefunden.';
}
areaSearch.addEventListener('input',renderAreaSearch);
areaSearch.addEventListener('keydown',event=>{if(event.key==='Escape'){areaResults.hidden=true;areaStatus.textContent='';}else if(event.key==='Enter'&&!areaResults.hidden){event.preventDefault();areaResults.querySelector('button')?.click();}});
document.addEventListener('click',event=>{if(!event.target.closest('.area-search'))areaResults.hidden=true;});
areaSearch.addEventListener('focus',()=>{if(areaSearch.value.trim())renderAreaSearch();});

show((location.hash||'#umsatz').slice(1)||'umsatz');
if(!document.getElementById('p_'+(location.hash||'#umsatz').slice(1)))show('umsatz');

// Verkäuferübersicht verwendet dieselben ausgewählten Exportdaten wie Umsatz.
function renderSellerDashboard(k, rows) {
  const val = key => Number.isFinite(Number(k[key])) && k[key] !== '' && k[key] != null ? Number(k[key]) : null;
  const money = n => n == null ? '–' : EUR(n,2);
  const revenue=val('Umsatz'), profit=val('Profit'), net=val('Netto Umsatz');
  document.getElementById('sd-period').textContent='Zeitraum '+dIso(k.start)+' bis '+dIso(k.ende)+' · '+(k.quelle||'Umsatzexport');
  document.getElementById('sd-tiles').innerHTML=[tile(money(revenue),'Umsatz (brutto)'),tile(money(profit),'Profit laut Export',profit==null?'':sign(profit),1),tile(profit==null||!revenue?'–':PCT(profit/revenue),'Marge auf Bruttoumsatz'),tile(val('Einheiten')==null?'–':L(val('Einheiten')),'Einheiten')].join('');
  const missing=rows.filter(r=>Number(r.einheiten)>0 && (r.einkauf==null || r.einkauf==='' || Number(r.einkauf)===0)).length;
  const losses=rows.filter(r=>Number(r.profit)<0).length;
  document.getElementById('sd-actions').innerHTML='<p><strong>'+L(losses)+'</strong> SKUs mit negativem Profit im Umsatzexport</p><p><strong>'+L(missing)+'</strong> verkaufte SKUs ohne oder mit 0 € Einkauf im Export – prüfen</p><p id="sd-stock">Bestandsdaten noch nicht verfügbar</p><p class="note">Details und Filter unter Umsatz bzw. Vorschlag FBA – Einsendungen.</p>';
  if(typeof renderDashboardStock==='function' && D.length) renderDashboardStock();
  const fields=[['Netto-Umsatz',net],['Gebühren',val('Gebühren')],['Einkauf',val('Einkauf')],['Werbekosten',val('Werbekosten')],['Retouren',val('Retouren')],['Profit laut Export',profit]];
  document.getElementById('sd-breakdown').innerHTML='<div class="tw"><table><tbody>'+fields.map(([label,value])=>'<tr><td class="l">'+E(label)+'</td><td>'+money(value)+'</td></tr>').join('')+'</tbody></table></div>';
  const markets=new Map(); rows.forEach(r=>{const name=String(r.mp||'Nicht angegeben'); markets.set(name,(markets.get(name)||0)+(Number(r.umsatz)||0));});
  bars(document.getElementById('sd-market'),[...markets].sort((a,b)=>b[1]-a[1]).map(([l,v])=>({l,v})),v=>money(v));
  const prepared=rows.map(r=>({...r,marge:Number(r.umsatz)?Number(r.profit)/Number(r.umsatz):0}));
  table(document.getElementById('sd-products'),[{k:'sku',l:'SKU',t:1},{k:'titel',l:'Produkt',t:1,w:1},{k:'einheiten',l:'Einheiten',f:v=>L(v)},{k:'umsatz',l:'Umsatz',f:v=>money(v),bar:1},{k:'profit',l:'Profit',f:v=>money(v),bar:'div'},{k:'marge',l:'Marge (brutto)',f:v=>PCT(v)}],prepared,{sort:'profit',search:['sku','titel'],filters:[{label:'Alle Produkte',fn:()=>true},{label:'Nur Verlust',fn:r=>Number(r.profit)<0},{label:'Einkauf prüfen',fn:r=>Number(r.einheiten)>0 && (r.einkauf==null||r.einkauf===''||Number(r.einkauf)===0)}]});
}

// ---- Umsatz
const R2=v=>Math.round(v*100)/100;
function dateBar(host,dates,onChange){
  if(!host||!dates.length)return;
  const min=dates[0],max=dates[dates.length-1];
  host.innerHTML=`<div class="bar zbar"><span class="note" style="margin:0">Zeitraum</span><input type="date" class="von" min="${min}" max="${max}" value="${min}"><span class="note" style="margin:0">bis</span><input type="date" class="bis" min="${min}" max="${max}" value="${max}"><button type="button" data-q="7">7 Tage</button><button type="button" data-q="14">14 Tage</button><button type="button" data-q="30">30 Tage</button><button type="button" data-q="0">Ganzer Export</button><span class="note zinfo" style="margin:0"></span></div>`;
  const von=host.querySelector('.von'),bis=host.querySelector('.bis'),info=host.querySelector('.zinfo');
  function fire(){
    let a=von.value||min,b=bis.value||max;
    if(a>b){const t=a;a=b;b=t;von.value=a;bis.value=b}
    const n=dates.filter(d=>d>=a&&d<=b).length;
    info.textContent=n+(n===1?' Tag':' Tage')+' mit Daten'+(a===min&&b===max?' · ganzer Export':'');
    onChange(a,b);
  }
  von.addEventListener('change',fire);bis.addEventListener('change',fire);
  host.querySelectorAll('button[data-q]').forEach(b=>b.addEventListener('click',()=>{
    const n=+b.dataset.q;
    if(!n){von.value=min;bis.value=max}else{von.value=dates[Math.max(0,dates.length-n)];bis.value=max}
    fire();
  }));
  fire();
}
(async()=>{
let k=null,R=[];
function paint(){
  R.forEach(r=>{r.marge=r.umsatz?r.profit/r.umsatz:0;r.pps=r.einheiten?r.profit/r.einheiten:0;r.tacos=r.umsatz?-r.adcost/r.umsatz:0});
  renderAlertsSales(k,R);
  renderSellerDashboard(k,R);
  const marge=k.Profit/k.Umsatz;
  document.getElementById('u_per').textContent=`Zeitraum ${k.start.split('-').reverse().join('.')} bis ${k.ende.split('-').reverse().join('.')} · Quelle: ${k.quelle}`;
  document.getElementById('u_tiles').innerHTML=[tile(EUR(k.Umsatz),'Umsatz (brutto)'),tile(EUR(k['Netto Umsatz']),'Netto-Umsatz'),tile(EUR(k.Profit),'Profit (netto)',sign(k.Profit),1),tile(PCT(marge),'Profit-Marge'),tile(L(k.Einheiten),'Einheiten'),tile(L(k.Bestellungen),'Bestellungen'),tile(EUR(k['Ø VK'],2),'Ø Verkaufspreis'),tile(EUR(-k.Werbekosten),'Werbekosten'),tile(PCT(-k.Werbekosten/k.Umsatz),'TACoS'),tile(EUR(-k['Gebühren']),'Gebühren'),tile(EUR(-k.Retouren),'Retouren'),tile(EUR(-k.Einkauf),'Einkauf (EK)')].join('');
  stack(document.getElementById('u_split'),[{l:'Organisch',v:k['Organischer Umsatz'],c:'var(--grn)'},{l:'Werbung direkt',v:k['Werbeumsatz'],c:'var(--acc)'},{l:'Halo-Umsatz',v:k['Halo Umsatz'],c:'var(--accent)'}]);
  const loss=R.filter(r=>r.profit<0);document.getElementById('u_loss').innerHTML=`<b class="neg">${loss.length}</b> SKUs mit Verlust · Summe <b class="neg">${EUR(sum(loss,'profit'))}</b>`;
  const m=(v)=>EUR(v,2),s=(v)=>`<span class="${sign(v)}">${EUR(v,2)}</span>`;
  table(document.getElementById('u_tab'),[
    {k:'sku',l:'SKU',t:1},{k:'titel',l:'Titel',t:1,w:1},{k:'umsatz',l:'Umsatz',f:m,bar:1},{k:'profit',l:'Profit',f:s,bar:'div'},{k:'marge',l:'Marge',f:v=>PCT(v)},{k:'einheiten',l:'Einheiten',f:v=>L(v)},{k:'einkauf',l:'Einkauf',f:m},{k:'gebuehren',l:'Gebühren',f:m},{k:'adcost',l:'Werbung',f:m},{k:'pps',l:'Profit/Stk',f:s},{k:'tacos',l:'TACoS',f:v=>PCT(v)},{k:'bsr',l:'BSR',f:v=>v?L(v):'–'}],R,
    {sort:'umsatz',search:['sku','titel'],filters:[{label:'Alle SKUs',fn:()=>1},{label:'Nur Verlust',fn:r=>r.profit<0},{label:'Marge unter 10 %',fn:r=>r.marge<0.1&&r.umsatz>0},{label:'Top-Profit (> 100 €)',fn:r=>r.profit>100},{label:'Werbung > Profit',fn:r=>-r.adcost>r.profit&&r.adcost<0}]});
}
await SmartekventoryAmazonPeriods.mount({
  host:document.getElementById('u_sel'),
  render:data=>{k=data.kpi;R=data.rows;paint()}
});
})();

// ---- Gebühren
(async()=>{
let S=[],D=[];
function paint(){
  const tot=sum(S,'netto');
  const by={};S.forEach(x=>by[x.gebuehr]=(by[x.gebuehr]||0)+x.netto);
  const top=Object.entries(by).sort((a,b)=>a[1]-b[1]).slice(0,10).map(([l,v])=>({l,v:-v,c:v<0?'var(--red)':'var(--grn)'}));
  document.getElementById('f_tiles').innerHTML=[tile(EUR(tot),'Summe netto (alle Posten)',sign(tot),1),tile(EUR(sum(S.filter(x=>x.netto<0),'netto')),'Belastungen','neg'),tile(EUR(sum(S.filter(x=>x.netto>0),'netto')),'Erstattungen / Gutschriften','pos')].join('');
  bars(document.getElementById('f_top'),top);
  const dd={};D.forEach(x=>dd[x.d]=(dd[x.d]||0)+x.v);
  cols(document.getElementById('f_day'),Object.keys(dd).sort().map(d=>({l:d.slice(8)+'.'+d.slice(5,7),v:dd[d],c:dd[d]<0?'var(--red)':'var(--grn)'})));
  table(document.getElementById('f_tab'),[{k:'typ',l:'Ereignis',t:1},{k:'gebuehr',l:'Gebührentyp',t:1},{k:'menge',l:'Menge',f:v=>L(v)},{k:'brutto',l:'Brutto',f:v=>EUR(v,2)},{k:'netto',l:'Netto',f:v=>`<span class="${sign(v)}">${EUR(v,2)}</span>`,bar:1}],S,{sort:'netto',dir:1,search:['typ','gebuehr']});
}
const DET=await get('data/fees_detail.php').then(x=>Array.isArray(x)?x:null).catch(()=>null);
if(DET&&DET.length){
  const tage=[...new Set(DET.map(x=>x.d))].sort();
  dateBar(document.getElementById('f_zeit'),tage,(von,bis)=>{
    const F=DET.filter(x=>x.d>=von&&x.d<=bis),m={},dd={};
    F.forEach(x=>{const k=x.typ+'\u0001'+x.geb;const a=m[k]||(m[k]={typ:x.typ,gebuehr:x.geb,brutto:0,ust:0,menge:0});a.brutto+=x.brutto;a.ust+=x.ust;a.menge+=x.menge;dd[x.d]=(dd[x.d]||0)+x.brutto});
    S=Object.values(m).map(a=>({typ:a.typ,gebuehr:a.gebuehr,menge:R2(a.menge),brutto:R2(a.brutto),netto:R2(a.brutto-a.ust)}));
    D=Object.keys(dd).sort().map(d=>({d:d,typ:'',v:R2(dd[d])}));
    paint();
  });
}else{
  [S,D]=await Promise.all([get('data/fees_summary.php'),get('data/fees_daily.php')]);
  paint();
}
})();

// ---- Werbung
(async()=>{
let C=[],T=[],D=[],K=[],FIL=false;
function paint(){
  C.forEach(c=>{c.acos=c.sales?c.spend/c.sales:null;c.cpc=c.klicks?c.spend/c.klicks:0;c.ctr=c.impr?c.klicks/c.impr:0});
  T.forEach(t=>{t.acos=t.sales?t.spend/t.sales:null});
  const sp=FIL?sum(K,'spend'):sum(C,'spend'),sa=FIL?sum(K,'sales'):sum(C,'sales');
  document.getElementById('a_tiles').innerHTML=[tile(EUR(sp),FIL?'Ausgaben (Zeitraum)':'Ausgaben (Kampagnen)','',1),tile(EUR(sa),FIL?'Werbeumsatz (Zeitraum)':'Werbeumsatz (7 Tage)'),tile(PCT(sp/sa),'ACOS'),tile(L(sa/sp,2),'ROAS'),tile(L(sum(C,'klicks')),FIL?'Klicks (ganzer Export)':'Klicks'),tile(EUR(sp/sum(C,'klicks'),2),FIL?'Ø CPC (ganzer Export)':'Ø CPC')].join('');
  cols(document.getElementById('a_day'),D.sort((a,b)=>a.d<b.d?-1:1).map(d=>({l:d.d.slice(8)+'.'+d.d.slice(5,7),v:d.spend})));
  const waste=T.filter(t=>t.spend>0&&t.kaeufe==0);document.getElementById('a_waste').innerHTML=`<b class="neg">${EUR(sum(waste,'spend'))}</b> Ausgaben für ${waste.length} Suchbegriffe ohne Kauf (30 Tage)`;
  const pc=v=>v==null?'–':PCT(v);
  table(document.getElementById('a_camp'),[{k:'name',l:'Kampagne',t:1},{k:'land',l:'Land',t:1},{k:'impr',l:'Impr.',f:v=>L(v)},{k:'klicks',l:'Klicks',f:v=>L(v)},{k:'ctr',l:'CTR',f:v=>PCT(v)},{k:'cpc',l:'CPC',f:v=>EUR(v,2)},{k:'spend',l:'Ausgaben',f:v=>EUR(v,2),bar:1},{k:'sales',l:'Umsatz',f:v=>EUR(v,2)},{k:'kaeufe',l:'Käufe',f:v=>L(v)},{k:'acos',l:'ACOS',f:pc}],C,{sort:'spend',search:['name','land'],filters:[{label:'Alle Kampagnen',fn:()=>1},{label:'ACOS über 40 %',fn:c=>c.acos>0.4},{label:'Ausgaben ohne Umsatz',fn:c=>c.spend>0&&!c.sales}]});
  table(document.getElementById('a_term'),[{k:'term',l:'Suchbegriff',t:1},{k:'camp',l:'Top-Kampagne',t:1},{k:'impr',l:'Impr.',f:v=>L(v)},{k:'klicks',l:'Klicks',f:v=>L(v)},{k:'spend',l:'Ausgaben',f:v=>EUR(v,2)},{k:'sales',l:'Umsatz',f:v=>EUR(v,2)},{k:'kaeufe',l:'Käufe',f:v=>L(v)},{k:'acos',l:'ACOS',f:pc}],T,{sort:'spend',search:['term','camp'],filters:[{label:'Alle Suchbegriffe',fn:()=>1},{label:'Ausgaben ohne Kauf (Streuverlust)',fn:t=>t.spend>0&&!t.kaeufe},{label:'Mit Käufen',fn:t=>t.kaeufe>0}]});
  K.forEach(x=>x.acos=x.sales?x.spend/x.sales:null);
  table(document.getElementById('a_sku'),[{k:'sku',l:'SKU',t:1},{k:'spend',l:'Ausgaben (7 T.)',f:v=>EUR(v,2)},{k:'sales',l:'Umsatz (7 T.)',f:v=>EUR(v,2)},{k:'acos',l:'ACOS',f:pc}],K,{sort:'spend',search:['sku']});
}
const [C0,T0,D0,K0]=await Promise.all([get('data/ads_campaigns.php'),get('data/ads_terms.php'),get('data/ads_daily.php'),get('data/ads_sku.php')]);
C=C0;T=T0;D=D0;K=K0;
const SD=await get('data/ads_sku_daily.php').then(x=>Array.isArray(x)?x:null).catch(()=>null);
if(SD&&SD.length){
  const tage=[...new Set(SD.map(x=>x.d))].sort();
  dateBar(document.getElementById('a_zeit'),tage,(von,bis)=>{
    const F=SD.filter(x=>x.d>=von&&x.d<=bis);
    FIL=!(von===tage[0]&&bis===tage[tage.length-1]);
    const m={},dd={};
    F.forEach(x=>{const a=m[x.sku]||(m[x.sku]={sku:x.sku,spend:0,sales:0});a.spend+=x.spend;a.sales+=x.sales;const b=dd[x.d]||(dd[x.d]={d:x.d,spend:0,sales:0});b.spend+=x.spend;b.sales+=x.sales});
    K=Object.values(m).map(a=>({sku:a.sku,spend:R2(a.spend),sales:R2(a.sales)}));
    D=Object.keys(dd).sort().map(d=>({d:d,spend:R2(dd[d].spend),sales:R2(dd[d].sales)}));
    paint();
  });
}else{ paint(); }
})();

// ---- Bestand
get('data/inventory.php').then(I=>{
  const ek=I.reduce((s,x)=>s+x.wert,0);
  document.getElementById('b_tiles').innerHTML=[tile(EUR(ek),'Inventurwert (EK netto)','',1),tile(L(sum(I,'verf')),'Verfügbar (Stück)'),tile(L(sum(I,'inb')),'Inbound (Stück)'),tile(L(sum(I,'res')),'Reserviert (Stück)'),tile(L(sum(I,'unf')),'Nicht verkaufbar (Stück)','neg'),tile(EUR(sum(I,'wert_unf')),'Wert nicht verkaufbar','neg')].join('');
  table(document.getElementById('b_tab'),[{k:'sku',l:'SKU',t:1},{k:'titel',l:'Titel',t:1,w:1,f:(v,r)=>az(v,r.asin)},{k:'verf',l:'Verfügbar',f:v=>L(v)},{k:'res',l:'Reserviert',f:v=>L(v)},{k:'inb',l:'Inbound',f:v=>L(v)},{k:'unf',l:'Nicht verk.',f:v=>L(v)},{k:'ges',l:'Gesamt',f:v=>L(v)},{k:'ek',l:'EK',f:v=>EUR(v,2)},{k:'wert',l:'Wert',f:v=>EUR(v,2),bar:1},{k:'hinweis',l:'Hinweis',t:1}],I,{sort:'wert',search:['sku','titel','asin'],filters:[{label:'Alle',fn:()=>1},{label:'Nicht verkaufbar > 0',fn:x=>x.unf>0},{label:'Verfügbar = 0',fn:x=>x.verf==0},{label:'Inbound > 0',fn:x=>x.inb>0}]});
});

// ---- Probleme
get('data/issues.php').then(P=>{
  // Je Artikel zusammengefasst
  const G={};
  P.forEach(x=>{const key=x.asin||x.sku;const g=G[key]||(G[key]={asin:x.asin,sku:x.sku,name:x.name,bestand:x.bestand,rel:0,anz:0,fehler:0,warn:0,codes:[],risk:''});
    g.anz++; if(x.grad=='Fehler')g.fehler++; else g.warn++;
    if(!g.codes.includes(x.code))g.codes.push(x.code);
    if(x.rel>g.rel)g.rel=x.rel;
    if(x.risk&&x.risk!=='-'&&!g.risk)g.risk=x.risk;});
  const A=Object.values(G).map(g=>Object.assign(g,{codeliste:g.codes.sort().join(', ')}));
  document.getElementById('p_sum').innerHTML=`<b>${L(A.length)}</b> Artikel betroffen · <b class="neg">${L(A.filter(a=>a.fehler>0).length)}</b> mit mindestens einem Fehler · Ø <b>${(P.length/A.length).toFixed(1)}</b> Meldungen je Artikel`;
  table(document.getElementById('p_art'),[
    {k:'name',l:'Artikel',t:1,w:1,f:(v,r)=>az(v,r.asin)},{k:'sku',l:'SKU',t:1},
    {k:'anz',l:'Meldungen',f:v=>L(v),bar:1},{k:'fehler',l:'davon Fehler',f:v=>v?`<span class="neg">${L(v)}</span>`:'–'},
    {k:'warn',l:'Warnungen',f:v=>v?L(v):'–'},{k:'codeliste',l:'Codes',t:1,w:1},
    {k:'bestand',l:'Bestand',f:v=>L(v)},{k:'risk',l:'Removal-Risiko',t:1},{k:'rel',l:'Umsatz 6 Mon.',f:v=>EUR(v,0)}],
    A,{sort:'rel',search:['name','sku','codeliste'],filters:[{label:'Alle Artikel',fn:()=>1},{label:'Nur mit Fehler',fn:r=>r.fehler>0},{label:'Nur mit Bestand',fn:r=>r.bestand>0},{label:'Mehrere Meldungen',fn:r=>r.anz>1}]});
  document.getElementById('p_tiles').innerHTML=[tile(L(P.filter(x=>x.grad=='Fehler').length),'Fehler (Top 300 nach Relevanz)','neg',1),tile(L(P.filter(x=>x.grad!='Fehler').length),'Warnungen'),tile(L(P.filter(x=>x.bestand>0).length),'davon mit Bestand')].join('');
  table(document.getElementById('p_tab'),[{k:'sku',l:'SKU',t:1},{k:'name',l:'Produkt',t:1,w:1,f:(v,r)=>az(v,r.asin)},{k:'grad',l:'Grad',t:1},{k:'code',l:'Code',t:1},{k:'msg',l:'Meldung',t:1,w:1},{k:'bestand',l:'Bestand',f:v=>L(v)},{k:'rel',l:'Umsatz 6 Mon.',f:v=>EUR(v)}],P,{sort:'rel',search:['sku','name','msg','code'],filters:[{label:'Alle',fn:()=>1},{label:'Nur Fehler',fn:x=>x.grad=='Fehler'},{label:'Mit Bestand',fn:x=>x.bestand>0}]});
});

// ================= eBay =================
const eget = n => get('data/' + n + '.php').then(x => Array.isArray(x) ? x : null).catch(() => null);
function hinweis(id, txt){ const h = document.getElementById(id); if (h) h.innerHTML = '<span class="note" style="margin:0">' + E(txt) + '</span>'; }
const pcn = v => v == null ? '–' : PCT(v);
// Zu viele Säulen werden unleserlich: ab 45 Tagen Wochen, ab 200 Tagen Monate
function verlauf(host, werte, farbe){
  const tage = Object.keys(werte).sort();
  if (!tage.length) { host.innerHTML = '<span class="note" style="margin:0">Keine Daten im Zeitraum.</span>'; return; }
  const n = tage.length;
  const stufe = n <= 45 ? 'tag' : (n <= 200 ? 'woche' : 'monat');
  const b = {};
  tage.forEach(d => {
    let k, l;
    if (stufe === 'tag') { k = d; l = d.slice(8) + '.' + d.slice(5,7); }
    else if (stufe === 'monat') { k = d.slice(0,7); l = k.slice(5) + '.' + k.slice(2,4); }
    else { const dt = new Date(d + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
           k = dt.toISOString().slice(0,10); l = k.slice(8) + '.' + k.slice(5,7); }
    const a = b[k] || (b[k] = { l: l, v: 0 }); a.v += werte[d];
  });
  const items = Object.keys(b).sort().map(k => ({ l: b[k].l, v: R2(b[k].v), c: farbe ? (b[k].v < 0 ? 'var(--red)' : 'var(--grn)') : undefined }));
  host.innerHTML = '';
  cols(host, items);
  if (stufe !== 'tag') host.insertAdjacentHTML('beforeend', '<div class="note" style="margin:16px 0 0">' + n + ' Tage, zusammengefasst nach ' + (stufe === 'woche' ? 'Kalenderwochen (Beschriftung = Wochenbeginn)' : 'Monaten') + '.</div>');
}

// ---- eBay: Umsatz
LAZY['ebay_umsatz']=(async () => {
  const S = await eget('ebay_sales');
  if (!S || !S.length) { hinweis('eu_sub', 'Noch keine eBay-Bestellungen geladen. Bestellbericht im Tab „Daten" hochladen.'); return; }
  const tage = [...new Set(S.map(x => x.d))].sort();
  let F = S;
  function paint(){
    const umsatz = F.reduce((s,x) => s + x.vk * x.anz, 0), stueck = F.reduce((s,x) => s + x.anz, 0);
    const versand = F.reduce((s,x) => s + x.versand, 0);
    const adsU = F.filter(x => x.ads).reduce((s,x) => s + x.vk * x.anz, 0);
    document.getElementById('eu_tiles').innerHTML = [
      tile(EUR(umsatz), 'Umsatz (brutto)', '', 1), tile(L(F.length), 'Bestellpositionen'), tile(L(stueck), 'Stück'),
      tile(EUR(stueck ? umsatz/stueck : 0, 2), 'Ø Verkaufspreis'), tile(PCT(umsatz ? adsU/umsatz : 0), 'davon über Anzeigen'),
      tile(EUR(versand), 'Versandentgelt')].join('');
    const dd = {}; F.forEach(x => dd[x.d] = (dd[x.d]||0) + x.vk * x.anz);
    verlauf(document.getElementById('eu_day'), dd);
    stack(document.getElementById('eu_ads'), [
      { l:'Über Anzeigen', v: R2(adsU), c:'var(--acc)' },
      { l:'Ohne Anzeigen', v: R2(umsatz-adsU), c:'var(--grn)' }]);
    const g = {};
    F.forEach(x => { const k = x.sku || x.item;
      const a = g[k] || (g[k] = { sku: x.sku || '–', item: x.item, titel: x.titel, umsatz:0, anz:0, pos:0, ads:0, versand:0 });
      a.umsatz += x.vk * x.anz; a.anz += x.anz; a.pos++; a.versand += x.versand; if (x.ads) a.ads += x.vk * x.anz; });
    const A = Object.values(g).map(a => Object.assign(a, { umsatz: R2(a.umsatz), versand: R2(a.versand),
      vk: a.anz ? R2(a.umsatz/a.anz) : 0, adsq: a.umsatz ? R2(a.ads/a.umsatz*1e4)/1e4 : 0 }));
    table(document.getElementById('eu_tab'), [
      { k:'titel', l:'Artikel', t:1, w:1 }, { k:'sku', l:'SKU', t:1 }, { k:'item', l:'Artikelnr.', t:1 },
      { k:'umsatz', l:'Umsatz', f: v => EUR(v,2), bar:1 }, { k:'anz', l:'Stück', f: v => L(v) },
      { k:'pos', l:'Positionen', f: v => L(v) }, { k:'vk', l:'Ø VK', f: v => EUR(v,2) },
      { k:'adsq', l:'Anteil Anzeigen', f: pcn }, { k:'versand', l:'Versand', f: v => EUR(v,2) }],
      A, { sort:'umsatz', search:['titel','sku','item'], filters:[
        { label:'Alle Artikel', fn:()=>1 }, { label:'Nur über Anzeigen', fn:r=>r.adsq>0 },
        { label:'Mehrfach verkauft', fn:r=>r.anz>1 }] });
  }
  document.getElementById('eu_sub').textContent = 'Aus dem eBay-Bestellbericht. Umsatz = Verkauft für × Anzahl, brutto. Käuferdaten aus dem Bericht werden nicht gespeichert.';
  dateBar(document.getElementById('eu_zeit'), tage, (von,bis) => { F = S.filter(x => x.d >= von && x.d <= bis); paint(); });
});

// ---- eBay: Gebühren
LAZY['ebay_gebuehren']=(async () => {
  const G = await eget('ebay_fees');
  if (!G || !G.length) { hinweis('ef_sub', 'Noch kein eBay-Transaktionsbericht geladen. Er liegt im Verkäufer-Cockpit unter Zahlungen → Berichte und lässt sich im Tab „Daten" hochladen.'); return; }
  const tage = [...new Set(G.map(x => x.d))].sort();
  let F = G;
  function paint(){
    const sum = F.reduce((s,x) => s + x.betrag, 0);
    document.getElementById('ef_tiles').innerHTML = [
      tile(EUR(sum), 'Summe (alle Posten)', sign(sum), 1),
      tile(EUR(F.filter(x=>x.betrag<0).reduce((s,x)=>s+x.betrag,0)), 'Belastungen', 'neg'),
      tile(EUR(F.filter(x=>x.betrag>0).reduce((s,x)=>s+x.betrag,0)), 'Gutschriften', 'pos')].join('');
    const by = {}; F.forEach(x => by[x.typ] = (by[x.typ]||0) + x.betrag);
    // Nur Kostenposten; Gutschriften stehen in der Tabelle darunter.
    bars(document.getElementById('ef_top'), Object.entries(by).filter(([,v]) => v < 0).sort((a,b)=>a[1]-b[1]).slice(0,10)
      .map(([l,v]) => ({ l, v: -v, c: 'var(--red)' })));
    const dd = {}; F.forEach(x => dd[x.d] = (dd[x.d]||0) + x.betrag);
    verlauf(document.getElementById('ef_day'), dd, 1);
    const m = {}; F.forEach(x => { const a = m[x.typ] || (m[x.typ] = { typ:x.typ, betrag:0, anz:0 }); a.betrag += x.betrag; a.anz += x.anz || 1; });
    table(document.getElementById('ef_tab'), [
      { k:'typ', l:'Art', t:1, w:1 }, { k:'anz', l:'Buchungen', f: v=>L(v) },
      { k:'betrag', l:'Betrag', f: v=>`<span class="${sign(v)}">${EUR(v,2)}</span>`, bar:'div' }],
      Object.values(m).map(a => Object.assign(a, { betrag: R2(a.betrag) })), { sort:'betrag', search:['typ'] });
  }
  document.getElementById('ef_sub').textContent = 'Gebühren einschließlich Steuer aus den geladenen eBay-Transaktionsberichten. Fall- und Einbehalt-Beträge sind nicht enthalten.';
  dateBar(document.getElementById('ef_zeit'), tage, (von,bis) => { F = G.filter(x => x.d >= von && x.d <= bis); paint(); });
});

// ---- eBay: Werbung
LAZY['ebay_werbung']=(async () => {
  const [C,Li,K,T] = await Promise.all([eget('ebay_ads_campaign'), eget('ebay_ads_listing'), eget('ebay_ads_keyword'), eget('ebay_ads_term')]);
  if (!Li || !Li.length) { hinweis('ew_sub', 'Noch keine eBay-Werbedaten geladen. Berichte aus dem Advertising-Cockpit im Tab „Daten" hochladen.'); return; }
  const spend = Li.reduce((s,x)=>s+x.spend,0), sales = Li.reduce((s,x)=>s+x.sales,0);
  const klicks = Li.reduce((s,x)=>s+x.klicks,0), impr = Li.reduce((s,x)=>s+x.impr,0);
  document.getElementById('ew_sub').textContent = 'Aus den Berichten des Advertising-Cockpits. Die Kennzahlen oben stammen aus dem Bericht je Angebot und decken beide Kampagnenarten ab.';
  document.getElementById('ew_tiles').innerHTML = [
    tile(EUR(spend), 'Anzeigengebühren', '', 1), tile(EUR(sales), 'Umsatz mit Anzeigen'),
    tile(PCT(sales ? spend/sales : 0), 'ACOS'), tile(L(sales ? sales/spend : 0, 2), 'ROAS'),
    tile(L(klicks), 'Klicks'), tile(PCT(impr ? klicks/impr : 0), 'CTR')].join('');
  if (C && C.length) {
    const cs = C.reduce((a,x)=>a+x.spend,0);
    if (Math.abs(cs - spend) > 0.01) {
      const h = document.getElementById('ew_camp');
      h.insertAdjacentHTML('beforebegin', '<div class="note" style="margin:0 0 10px">Dieser Kampagnenbericht deckt ' + EUR(cs) + ' der insgesamt ' + EUR(spend) + ' Gebühren ab. Für die übrigen ' + EUR(spend-cs) + ' fehlt der Kampagnenbericht der anderen Kampagnenart. Im Advertising-Cockpit anfordern und hier ergänzen.</div>');
    }
    bars(document.getElementById('ew_bars'), C.filter(c=>c.spend>0).sort((a,b)=>b.spend-a.spend).slice(0,10).map(c=>({ l:c.name, v:c.spend })));
    table(document.getElementById('ew_camp'), [
      { k:'name', l:'Kampagne', t:1, w:1 }, { k:'status', l:'Status', t:1 }, { k:'strategie', l:'Strategie', t:1 },
      { k:'budget', l:'Tagesbudget', f: v=>EUR(v,2) }, { k:'impr', l:'Impr.', f: v=>L(v) }, { k:'klicks', l:'Klicks', f: v=>L(v) },
      { k:'ctr', l:'CTR', f: pcn }, { k:'spend', l:'Gebühren', f: v=>EUR(v,2), bar:1 }, { k:'sales', l:'Umsatz', f: v=>EUR(v,2) },
      { k:'stueck', l:'Stück', f: v=>L(v) }, { k:'acos', l:'ACOS', f: pcn }],
      C, { sort:'spend', search:['name','status'], filters:[{ label:'Alle Kampagnen', fn:()=>1 }, { label:'Nur aktive', fn:r=>/aktiv/i.test(r.status) }, { label:'Mit Ausgaben', fn:r=>r.spend>0 }] });
  } else { document.getElementById('ew_camp').innerHTML = '<span class="note" style="margin:0">Kampagnenbericht nicht geladen.</span>'; }
  table(document.getElementById('ew_list'), [
    { k:'titel', l:'Angebot', t:1, w:1 }, { k:'kampagne', l:'Kampagne', t:1 }, { k:'item', l:'Artikelnr.', t:1 },
    { k:'impr', l:'Impr.', f: v=>L(v) }, { k:'klicks', l:'Klicks', f: v=>L(v) }, { k:'ctr', l:'CTR', f: pcn },
    { k:'spend', l:'Gebühren', f: v=>EUR(v,2), bar:1 }, { k:'sales', l:'Umsatz', f: v=>EUR(v,2) },
    { k:'stueck', l:'Stück', f: v=>L(v) }, { k:'acos', l:'ACOS', f: pcn }],
    Li, { sort:'spend', search:['titel','kampagne','item'], filters:[
      { label:'Alle Angebote', fn:()=>1 }, { label:'Mit Ausgaben', fn:r=>r.spend>0 },
      { label:'Gebühren ohne Verkauf', fn:r=>r.spend>0&&!r.stueck }, { label:'ACOS über 20 %', fn:r=>r.acos>0.2 }] });
  if (K && K.length) table(document.getElementById('ew_kw'), [
    { k:'kw', l:'Keyword', t:1, w:1 }, { k:'typ', l:'Typ', t:1 }, { k:'kampagne', l:'Kampagne', t:1 },
    { k:'gebot', l:'Gebot', f: v=>EUR(v,2) }, { k:'impr', l:'Impr.', f: v=>L(v) }, { k:'klicks', l:'Klicks', f: v=>L(v) },
    { k:'spend', l:'Gebühren', f: v=>EUR(v,2), bar:1 }, { k:'sales', l:'Umsatz', f: v=>EUR(v,2) }, { k:'acos', l:'ACOS', f: pcn }],
    K, { sort:'spend', search:['kw','kampagne'], filters:[{ label:'Alle Keywords', fn:()=>1 }, { label:'Mit Ausgaben', fn:r=>r.spend>0 }, { label:'Gebühren ohne Verkauf', fn:r=>r.spend>0&&!r.stueck }] });
  if (T && T.length) {
    const waste = T.filter(t => t.spend > 0 && !t.stueck);
    document.getElementById('ew_waste').innerHTML = `<b class="neg">${EUR(waste.reduce((s,x)=>s+x.spend,0))}</b> Gebühren für ${L(waste.length)} Suchanfragen ohne Verkauf`;
    table(document.getElementById('ew_term'), [
      { k:'term', l:'Suchanfrage', t:1, w:1 }, { k:'kampagne', l:'Kampagne', t:1 },
      { k:'impr', l:'Impr.', f: v=>L(v) }, { k:'klicks', l:'Klicks', f: v=>L(v) },
      { k:'spend', l:'Gebühren', f: v=>EUR(v,2), bar:1 }, { k:'sales', l:'Umsatz', f: v=>EUR(v,2) },
      { k:'stueck', l:'Stück', f: v=>L(v) }, { k:'acos', l:'ACOS', f: pcn }],
      T, { sort:'spend', search:['term','kampagne'], filters:[{ label:'Alle Suchanfragen', fn:()=>1 }, { label:'Mit Ausgaben', fn:r=>r.spend>0 }, { label:'Gebühren ohne Verkauf', fn:r=>r.spend>0&&!r.stueck }] });
  }
});

// ---- eBay: Angebote
LAZY['ebay_angebote']=(async () => {
  const A = await eget('ebay_listings');
  if (!A || !A.length) { hinweis('ea_sub', 'Noch keine eBay-Angebote geladen. Bericht „Alle aktiven Angebote" im Tab „Daten" hochladen.'); return; }
  const wert = A.reduce((s,x) => s + x.preis * x.menge, 0);
  document.getElementById('ea_sub').textContent = 'Aus dem Bericht „Alle aktiven Angebote". Der Wert ist zum Verkaufspreis gerechnet, nicht zum Einkauf.';
  document.getElementById('ea_tiles').innerHTML = [
    tile(L(A.length), 'Aktive Angebote', '', 1), tile(L(A.reduce((s,x)=>s+x.menge,0)), 'Verfügbare Stück'),
    tile(EUR(wert), 'Wert zum VK'), tile(L(A.reduce((s,x)=>s+x.beobachter,0)), 'Beobachter'),
    tile(L(A.filter(x=>!x.sku).length), 'ohne SKU'), tile(L(A.filter(x=>!x.menge).length), 'ohne Bestand')].join('');
  table(document.getElementById('ea_tab'), [
    { k:'titel', l:'Angebot', t:1, w:1 }, { k:'sku', l:'SKU', t:1 }, { k:'item', l:'Artikelnr.', t:1 },
    { k:'preis', l:'Preis', f: v=>EUR(v,2) }, { k:'menge', l:'Verfügbar', f: v=>L(v), bar:1 },
    { k:'verkauft', l:'Verkauft', f: v=>L(v) }, { k:'beobachter', l:'Beobachter', f: v=>L(v) },
    { k:'format', l:'Format', t:1 }, { k:'kat', l:'Kategorie', t:1, w:1 }],
    A, { sort:'verkauft', search:['titel','sku','item','kat'], max:300, filters:[
      { label:'Alle Angebote', fn:()=>1 }, { label:'Ohne SKU', fn:r=>!r.sku }, { label:'Ohne Bestand', fn:r=>!r.menge },
      { label:'Mit Beobachtern', fn:r=>r.beobachter>0 }, { label:'Nie verkauft', fn:r=>!r.verkauft }] });
});

})();
</script>
<script>(function(){
const TOKEN=<?php echo json_encode($_SESSION['up']); ?>;
const $=id=>document.getElementById(id);
// Ansicht: automatisch (Systemeinstellung) / hell / dunkel
const MODES=[['','automatisch'],['light','hell'],['dark','dunkel']];
const tb=$('theme');
function setTheme(v){
  const m=MODES.find(m=>m[0]===v)||MODES[0];
  try{m[0]?localStorage.setItem('smk_theme',m[0]):localStorage.removeItem('smk_theme')}catch(e){}
  if(m[0])document.documentElement.setAttribute('data-theme',m[0]);else document.documentElement.removeAttribute('data-theme');
  tb.textContent='Ansicht: '+m[1];
}
let cm='';try{cm=localStorage.getItem('smk_theme')||''}catch(e){}
setTheme(cm);
tb.addEventListener('click',()=>{const i=MODES.findIndex(m=>m[0]===(document.documentElement.getAttribute('data-theme')||''));setTheme(MODES[(i+1)%MODES.length][0])});
const NAMES={ebay_sales:'eBay-Bestellungen',ebay_listings:'eBay-Angebote',ebay_ads_campaign:'eBay-Kampagnen',ebay_ads_listing:'eBay-Werbung je Angebot',ebay_ads_keyword:'eBay-Keywords',ebay_ads_term:'eBay-Suchanfragen',ebay_fees:'eBay-Gebühren',revenue:'Umsatz je SKU',kpi:'Umsatz-Kennzahlen',fees_detail:'Gebühren je Tag und Typ',ads_sku_daily:'Werbung je Tag und SKU',revenue_index:'Liste der Umsatz-Zeiträume',ads_campaigns:'Werbekampagnen',ads_terms:'Suchbegriffe',ads_sku:'Werbung je SKU',ads_daily:'Werbung je Tag',fees_summary:'Gebühren (Summen)',fees_daily:'Gebühren je Tag',inventory:'FBA-Inventur',issues:'Listing-Probleme',sim:'simventory-Produkte',amz:'Amazon-Restock'};
let picked=[]; // {name,type,text,err}
const dz=$('dz'),inp=$('dfiles');
async function add(files){
  for(const f of files){
    const e={name:f.name};
    try{e.text=await f.text();e.type=SMK.detect(e.text);
      if(!e.type)e.err='Typ nicht erkannt, wird übersprungen';
      else{const i=SMK.info(e.text);e.von=i.von;e.bis=i.bis;e.variante=i.variante;
        e.key=/^ebayAds/.test(e.type)?e.type+'|'+e.variante:e.type;}
    }catch(x){e.err='Datei nicht lesbar'}
    // Gleiche Berichtsart und gleiche Kampagnenart ersetzen sich; Premium und Basis ergänzen sich.
    // Bei Doppelung gewinnt der Bericht mit dem längeren Zeitraum, sonst die größere Datei.
    if(e.key && e.type==='ebayFees'){
      if(!e.von || !e.bis) e.err='Berichtszeitraum nicht erkennbar; Datei kann nicht sicher zusammengeführt werden.';
      else if(picked.some(p=>p.type==='ebayFees'&&!p.err&&e.von<=p.bis&&p.von<=e.bis)) e.err='Zeitraum überschneidet sich mit einem bereits ausgewählten Bericht.';
    }
    if(e.key && e.type!=='ebayFees'){
      const alt=picked.find(p=>p.key===e.key);
      if(alt){
        const spanne=x=>(x.von&&x.bis)?(Date.parse(x.bis)-Date.parse(x.von)):-1;
        const besser=spanne(e)>spanne(alt)||(spanne(e)===spanne(alt)&&e.text.length>alt.text.length);
        picked=picked.filter(p=>p!==alt);
        if(!besser){picked.push(Object.assign({},alt,{ersetzt:e.name}));draw();continue}
        e.ersetzt=alt.name;
      }
    }
    picked.push(e)
  }
  draw()
}
function draw(){
  const l=$('dlist');l.textContent='';
  picked.forEach(p=>{const d=document.createElement('div');
    const a=document.createElement('span');a.className=p.err?'no':'ok';a.textContent=p.err?'✕':'✓';
    const b=document.createElement('span');b.className='fn';
    let z=p.type?' · '+SMK.LABEL[p.type]:'';
    if(p.von&&p.bis)z+=' · '+dIso(p.von)+' bis '+dIso(p.bis);
    if(p.variante==='basis')z+=' · Basis-Kampagnen';
    b.textContent=p.name+z;
    const c=document.createElement('span');c.className='st';
    c.textContent=p.err||(p.ersetzt?'ersetzt eine doppelte Datei':'bereit');
    if(p.ersetzt)c.title='Statt: '+p.ersetzt;
    d.append(a,b,c);l.appendChild(d)});
  const ok=picked.some(p=>!p.err);$('dgo').disabled=!ok||picked.some(p=>p.type==='ebayFees'&&p.err);$('dclr').hidden=!picked.length;
}
dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});
dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');add([...e.dataTransfer.files])});
inp.addEventListener('change',()=>{add([...inp.files]);inp.value=''});
$('dclr').addEventListener('click',()=>{picked=[];$('dmsg').textContent='';draw()});
async function post(name,rows,file){
  const r=await fetch('save.php',{method:'POST',headers:{'Content-Type':'application/json','X-Token':TOKEN},body:JSON.stringify({name,rows,file})});
  const j=await r.json().catch(()=>({ok:false,error:'Serverantwort nicht lesbar (HTTP '+r.status+')'}));
  if(!j.ok)throw new Error(NAMES[name]+': '+(j.error||'Fehler'));return j
}
async function stored(n){const r=await fetch('data/'+n+'.php');if(!r.ok)throw new Error('Gespeicherte Daten für '+n+' nicht lesbar');return r.text()}
$('dgo').addEventListener('click',async()=>{
  const btn=$('dgo'),msg=$('dmsg');
  if(picked.some(p=>p.type==='ebayFees'&&!p.err) && !confirm('Die ausgewählten eBay-Transaktionsberichte ersetzen die bisher gespeicherte Gebührenauswertung. Bitte alle benötigten, nicht überlappenden Zeiträume gemeinsam auswählen. Fortfahren?')) return;
  btn.disabled=true;msg.textContent='Wandle um …';
  try{
    const out={},src={};let simR=null,rsR=null,per=null,perSrc='';
    for(const p of picked.filter(p=>!p.err)){
      const r=SMK.conv[p.type](p.text);
      if(p.type==='sim'){simR=r}
      if(p.type==='restock'){rsR=r}
      if(p.type==='revenue'&&r._period){per=r._period;perSrc=p.name}
      for(const k of Object.keys(r)){if(k[0]!=='_'){
        if(Array.isArray(out[k])&&Array.isArray(r[k])){out[k]=out[k].concat(r[k]);src[k]+=' + '+p.name}
        else{out[k]=r[k];src[k]=p.name}}}
    }
    if(simR||rsR){
      let simLast,simKeep,restock;
      if(simR){simLast=simR._simLast;simKeep=simR._simKeep}
      else{const rows=(await stored('sim')).trim().split('\n').map(l=>JSON.parse(l));simLast={};simKeep=new Set();rows.forEach(x=>{simLast[x.asin]={Name:x.name,SKU:x.sku,EK:String(x.ek).replace('.',',')};simKeep.add(x.asin)});
        // Artikel, die zwar im Restock-Bericht stehen, aber nicht im gespeicherten simventory-Auszug: Stammdaten aus dem bisherigen Amazon-Stand übernehmen, damit sie nicht wegfallen
        try{(await stored('amz')).trim().split('\n').map(l=>JSON.parse(l)).forEach(x=>{if(!simLast[x.asin])simLast[x.asin]={Name:x.name,SKU:x.sku,EK:String(x.ek).replace('.',',')}})}catch(e){}}
      if(rsR){restock=rsR._restock}
      else{const rows=(await stored('amz')).trim().split('\n').map(l=>JSON.parse(l));restock={};rows.forEach(x=>{restock[x.asin]={asin:x.asin,name:x.name,sku:x.sku,u30:x.u30,avail:x.avail,inb:x.inb,tot:x.tot,rec:x.rec,alert:x.alert,ek:x.ek}})}
      out.amz=SMK.joinAmz(restock,simLast,simKeep);src.amz=(rsR?picked.find(p=>p.type==='restock').name:'gespeicherter Restock')+(simR?' + '+picked.find(p=>p.type==='sim').name:'')
    }
    // Umsatz zusätzlich unter seinem Zeitraum ablegen und in die Zeitraumliste eintragen
    if(per&&per.start&&per.ende){
      const name='rev_'+per.start+'_'+per.ende;
      out[name]={kpi:out.kpi,rows:out.revenue};src[name]=perSrc;
      NAMES[name]='Umsatz '+dIso(per.start)+' bis '+dIso(per.ende);
      let idx=[];try{const t=await stored('revenue_index');idx=JSON.parse(t)||[]}catch(e){}
      if(!Array.isArray(idx))idx=[];
      idx=idx.filter(z=>!(z.s===per.start&&z.e===per.ende));
      idx.push({s:per.start,e:per.ende,label:per.label||'',ts:Math.floor(Date.now()/1000)});
      idx.sort((a,b)=>a.s<b.s?1:(a.s>b.s?-1:0));
      out.revenue_index=idx;src.revenue_index=perSrc;
    }
    const keys=Object.keys(out);let done=0;
    for(const k of keys){msg.textContent='Speichere '+(NAMES[k]||k)+' ('+(++done)+'/'+keys.length+') …';await post(k,out[k],src[k])}
    msg.textContent=keys.length+' Datensätze gespeichert. Seite lädt neu …';
    setTimeout(()=>{location.hash='daten';location.reload()},900)
  }catch(x){msg.textContent='Fehler: '+x.message;btn.disabled=false}
});
// Stand
fetch('data/meta.php').then(r=>r.ok?r.json():{}).catch(()=>({})).then(m=>{
  const tb=document.querySelector('#dstate tbody');tb.textContent='';
  const alle=Object.keys(NAMES).concat(Object.keys(m).filter(k=>!(k in NAMES)));
  alle.forEach(k=>{const tr=document.createElement('tr'),v=m[k];
    if(/^rev_/.test(k)&&!NAMES[k])NAMES[k]='Umsatz '+dIso(k.slice(4,14))+' bis '+dIso(k.slice(15,25));
    [NAMES[k],v?v.file||'':'ursprünglicher Import',v?String(v.n):'',v?new Date(v.t*1000).toLocaleString('de-DE'):'-'].forEach((t,i)=>{const td=document.createElement('td');if(i==0||i==1||i==3)td.className='l';td.textContent=t;tr.appendChild(td)});tb.appendChild(tr)});
  const ts=Object.values(m).map(v=>v.t).sort().pop();
  if(ts){const f=document.querySelector('.foot');if(f){const d=document.createElement('div');d.style.marginTop='8px';const tage=Math.floor((Date.now()/1000-ts)/86400);
    d.textContent='Letzter Datenimport: '+new Date(ts*1000).toLocaleDateString('de-DE')+(tage<1?' (heute)':tage==1?' (gestern)':' (vor '+tage+' Tagen)');f.insertBefore(d,f.firstChild)}}
});
})();</script>

<script src="shopify-ui.js?v=20261127-2"></script>
<script src="team-v2.js?v=20261128-2"></script>
<script src="smartekex.js?v=20261128-1"></script>
</body></html>
