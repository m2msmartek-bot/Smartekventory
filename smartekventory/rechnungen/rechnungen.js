/* Rechnungen (Testansicht) – eigener Aufbau, nur Testdaten. Keine Verbindung zu easybill.
   Später: Datenquelle durch easybill-REST-API ersetzen (siehe README). */
(function () {
  'use strict';
  var KEY = 'smk-rechnungen-test-v1';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var eur = function (n, currency) { var code=['EUR','USD','GBP','CHF'].indexOf(currency)>=0?currency:'EUR'; return (Math.round(n * 100) / 100).toLocaleString('de-DE', { style: 'currency', currency: code }); };
  var dmy = function (iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; };
  var addDays = function (iso, d) { var t = new Date(iso + 'T12:00:00'); t.setDate(t.getDate() + d); return t.toISOString().slice(0, 10); };
  var TODAY = new Date().toISOString().slice(0, 10);

  var TYPES = {
    rechnungen: { label: 'Rechnungen', one: 'Rechnung', pre: 'RE', st: ['entwurf', 'offen', 'bezahlt', 'ueberfaellig'] },
    angebote: { label: 'Angebote', one: 'Angebot', pre: 'AN', st: ['entwurf', 'offen', 'angenommen', 'abgelehnt'] },
    proforma: { label: 'Proforma-Rechnungen', one: 'Proforma-Rechnung', pre: 'PR', st: ['entwurf', 'offen', 'erledigt'] },
    auftraege: { label: 'Auftragsbestätigungen', one: 'Auftragsbestätigung', pre: 'AB', st: ['entwurf', 'offen', 'erledigt'] },
    auftrag: { label: 'Aufträge', one: 'Auftrag', pre: 'AU', st: ['entwurf', 'offen', 'erledigt'] },
    bestellungen: { label: 'Bestellungen', one: 'Bestellung', pre: 'BE', st: ['entwurf', 'offen', 'erledigt'] },
    lieferscheine: { label: 'Lieferscheine', one: 'Lieferschein', pre: 'LS', st: ['entwurf', 'offen', 'erledigt'] },
    gutschriften: { label: 'Gutschriften', one: 'Gutschrift', pre: 'GS', st: ['entwurf', 'offen', 'erledigt'] },
    stornos: { label: 'Stornorechnungen', one: 'Stornorechnung', pre: 'ST', st: ['entwurf', 'erledigt'] },
    mahnungen: { label: 'Mahnungen', one: 'Mahnung', pre: 'MA', st: ['entwurf', 'offen', 'erledigt'] }
  };
  var STL = { entwurf: 'Entwurf', offen: 'Offen', bezahlt: 'Bezahlt', ueberfaellig: 'Überfällig', angenommen: 'Angenommen', abgelehnt: 'Abgelehnt', erledigt: 'Erledigt' };
  var SHOPS = ['DieBallerei', 'Filtertüten24', 'Glandium', 'Rohrreinigungsschlauch24', 'M&M Smartek'];

  function seed() {
    var kunden = [
      { id: 1, nr: 'K-1001', name: 'Testkunde Muster GmbH', person: 'Erika Beispiel', email: 'test1@example.invalid', ort: '12345 Musterstadt', land: 'DE', ustid: '' },
      { id: 2, nr: 'K-1002', name: 'Beispiel Handel KG', person: 'Max Probe', email: 'test2@example.invalid', ort: '54321 Testdorf', land: 'DE', ustid: '' },
      { id: 3, nr: 'K-1003', name: 'Demo Werkstatt', person: 'Lena Platzhalter', email: 'test3@example.invalid', ort: '1010 Wien', land: 'AT', ustid: '' },
      { id: 4, nr: 'K-1004', name: 'Privatkunde Test', person: 'Tom Test', email: 'test4@example.invalid', ort: '80000 Probeheim', land: 'DE', ustid: '' }
    ];
    var artikel = [
      { id: 1, nr: 'A-100', name: 'Reinigungsschlauch 20 m (Test)', preis: 49.9, ust: 19, einheit: 'Stk' },
      { id: 2, nr: 'A-200', name: 'Filtertüten Gr. 4, 100 Stk (Test)', preis: 6.5, ust: 19, einheit: 'Pck' },
      { id: 3, nr: 'A-300', name: 'Zubehör-Set (Test)', preis: 19.0, ust: 19, einheit: 'Stk' },
      { id: 4, nr: 'A-400', name: 'Versandpauschale', preis: 4.9, ust: 19, einheit: 'psch' }
    ];
    var docs = [], n = 0;
    function mk(type, kid, shop, date, st, pos) {
      n++; var cnt = docs.filter(function (d) { return d.type === type; }).length + 1;
      docs.push({ id: n, type: type, nr: TYPES[type].pre + '-2026-' + String(cnt).padStart(4, '0'), kunde: kid, shop: shop, datum: date, faellig: addDays(date, 14), status: st, text: '', pos: pos });
    }
    mk('rechnungen', 1, SHOPS[3], addDays(TODAY, -40), 'bezahlt', [{ a: 1, m: 2 }, { a: 4, m: 1 }]);
    mk('rechnungen', 2, SHOPS[1], addDays(TODAY, -25), 'ueberfaellig', [{ a: 2, m: 20 }]);
    mk('rechnungen', 3, SHOPS[0], addDays(TODAY, -6), 'offen', [{ a: 3, m: 3 }, { a: 4, m: 1 }]);
    mk('rechnungen', 4, SHOPS[4], addDays(TODAY, -1), 'entwurf', [{ a: 1, m: 1 }]);
    mk('angebote', 2, SHOPS[1], addDays(TODAY, -10), 'offen', [{ a: 2, m: 100 }]);
    mk('angebote', 1, SHOPS[3], addDays(TODAY, -30), 'angenommen', [{ a: 1, m: 5 }]);
    mk('auftraege', 1, SHOPS[3], addDays(TODAY, -29), 'erledigt', [{ a: 1, m: 5 }]);
    mk('lieferscheine', 1, SHOPS[3], addDays(TODAY, -28), 'erledigt', [{ a: 1, m: 5 }]);
    mk('gutschriften', 3, SHOPS[0], addDays(TODAY, -3), 'offen', [{ a: 3, m: 1 }]);
    mk('mahnungen', 2, SHOPS[1], addDays(TODAY, -2), 'offen', [{ a: 2, m: 20 }]);
    docs.forEach(function (d) { d.pos = d.pos.map(function (p) { var a = artikel.filter(function (x) { return x.id === p.a; })[0]; return { text: a.name, menge: p.m, einheit: a.einheit, preis: a.preis, ust: a.ust }; }); });
    var zahlungen = [{ id: 1, doc: 1, datum: addDays(TODAY, -33), betrag: 0, art: 'Überweisung', notiz: 'Testzahlung' }];
    var wiederkehrend = [{ id: 1, kunde: 2, shop: SHOPS[1], intervall: 'monatlich', naechste: addDays(TODAY, 5), text: 'Abo Filtertüten (Test)', betrag: 39 }];
    var db = { kunden: kunden, artikel: artikel, docs: docs, zahlungen: zahlungen, wiederkehrend: wiederkehrend, nextId: 100,
      einst: { firma: 'Testfirma (Platzhalter)', zahlungsziel: 14, nummernkreis: 'RE-{JAHR}-{NR}', kleinunternehmer: false, waehrung: 'EUR' } };
    zahlungen[0].betrag = total(docs[0]).brutto;
    return db;
  }
  function load() {
    var stored; try { stored=localStorage.getItem(KEY); } catch(e) { document.getElementById('app').textContent='Der Browser-Speicher ist nicht verfügbar. Die Testdaten wurden nicht verändert.'; throw e; }
    if (!stored) return seed();
    try { var data=JSON.parse(stored); if(!data || !Array.isArray(data.docs) || !Array.isArray(data.kunden) || !Array.isArray(data.artikel) || !Array.isArray(data.zahlungen) || !Array.isArray(data.wiederkehrend) || !data.einst) throw new Error('Testdaten ungültig'); return data; }
    catch(e) { document.getElementById('app').textContent='Die gespeicherten Testdaten konnten nicht geladen werden. Sie wurden nicht überschrieben. Bitte zuerst eine Sicherung prüfen.'; throw e; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { alert('Speichern fehlgeschlagen. Bitte Browser-Speicher und verfügbare Kapazität prüfen.'); throw e; } }
  function total(d) {
    if (d.berechnungVersion === 2) return EasySmartekSettingsCore.calculate(d.pos,d.preisart==='brutto'?'brutto':'netto',d.type==='gutschriften'||d.type==='stornos'?-1:1);
    var netto = 0, ust = {};
    d.pos.forEach(function (p) { var z = (+p.menge || 0) * (+p.preis || 0); netto += z; ust[p.ust] = (ust[p.ust] || 0) + z * (+p.ust || 0) / 100; });
    var u = Object.keys(ust).reduce(function (s, k) { return s + ust[k]; }, 0);
    var sign = d.type === 'gutschriften' || d.type === 'stornos' ? -1 : 1;
    return { netto: sign * netto, ust: ust, ustSum: sign * u, brutto: sign * (netto + u) };
  }
  var db = load();
  var kunde = function (id) { return db.kunden.filter(function (k) { return k.id === +id; })[0] || { name: '–' }; };
  var st = function (s) { return '<span class="st ' + esc(s) + '">' + esc(STL[s] || s) + '</span>'; };

  var NAV = [
    ['Übersicht', [['dashboard', 'Dashboard'], ['benachrichtigungen', 'Benachrichtigungen']]],
    ['Dokumente', [['alle', 'Alle Dokumente'], ['rechnungen', 'Rechnungen'], ['proforma', 'Proforma-Rechnungen'], ['gutschriften', 'Gutschriften'], ['stornos', 'Stornorechnungen'], ['wiederkehrend', 'Wiederkehrende Dokumente'], ['angebote', 'Angebote'], ['auftrag', 'Aufträge'], ['auftraege', 'Auftragsbestätigungen'], ['lieferscheine', 'Lieferscheine'], ['bestellungen', 'Bestellungen'], ['mahnungen', 'Mahnungen'], ['schriftverkehr', 'Schriftverkehr'], ['archiv', 'Archiv'], ['postausgang', 'Postausgang']]],
    ['Stammdaten', [['eingangsbelege', 'Belege'], ['kunden', 'Kontakte'], ['artikel', 'Artikel & Leistungen']]],
    ['Finanzen', [['bank', 'Bankkontenabgleich'], ['sepa', 'SEPA'], ['zahlungen', 'Zahlungsmanagement'], ['berichte', 'Berichte']]],
    ['System', [['briefpapier', 'Dokumentenbuilder1 · Briefpapier'], ['hilfe', 'Hilfe & Support'], ['einstellungen', 'Einstellungen']]]
  ];
  var root = document.getElementById('app');
  var profileState = {loaded:false,loading:false,profiles:[]};

  var lang = localStorage.getItem('smk-rechnungen-language') === 'en' ? 'en' : 'de';
  var EN = {"Alle einklappen":"Collapse all","Übersicht":"Overview","Dokumente":"Documents","Stammdaten":"Master data","Finanzen":"Finance","System":"System","Dashboard":"Dashboard","Benachrichtigungen":"Notifications","Alle Dokumente":"All documents","Rechnungen":"Invoices","Rechnung":"Invoice","Proforma-Rechnungen":"Pro forma invoices","Proforma-Rechnung":"Pro forma invoice","Gutschriften":"Credit notes","Gutschrift":"Credit note","Stornorechnungen":"Cancellations","Stornorechnung":"Cancellation","Wiederkehrende Dokumente":"Recurring documents","Angebote":"Quotes","Angebot":"Quote","Aufträge":"Orders","Auftrag":"Order","Auftragsbestätigungen":"Order confirmations","Auftragsbestätigung":"Order confirmation","Lieferscheine":"Delivery notes","Lieferschein":"Delivery note","Bestellungen":"Purchase orders","Bestellung":"Purchase order","Mahnungen":"Reminders","Mahnung":"Reminder","Schriftverkehr":"Correspondence","Archiv":"Archive","Postausgang":"Outbox","Belege":"Receipts","Kontakte":"Contacts","Artikel & Leistungen":"Items & services","Bankkontenabgleich":"Bank reconciliation","Zahlungsmanagement":"Payment management","Berichte":"Reports","Einstellungen":"Settings","Testversion: Testrechnungen erstellen und über „Drucken / PDF“ als PDF speichern. Daten bleiben in diesem Browser; keine Verbindung zu easybill.":"Demo: Create test invoices and save them as PDFs using “Print / PDF”. Data stays in this browser; not connected to easybill.","Willkommen zurück, Mathias":"Welcome back, Mathias","Hier ist dein Überblick für heute.":"Here is your overview for today.","Neues Dokument":"New document","Arbeitsbereich":"Workspace","Aufgaben":"Tasks","Aktuell gibt es keine Aufgabenübersicht.":"There is no task overview yet.","Zuletzt bearbeitete Dokumente":"Recently edited documents","Alle Dokumente ansehen":"View all documents","Rechnung erstellen":"Create invoice","Angebot erstellen":"Create quote","Testdaten zurücksetzen":"Reset demo data","Offene Rechnungen":"Open invoices","Überfällig":"Overdue","Umsatz diesen Monat (brutto)":"Revenue this month (gross)","Entwürfe":"Drafts","Entwurf":"Draft","Offen":"Open","Bezahlt":"Paid","Angenommen":"Accepted","Abgelehnt":"Declined","Erledigt":"Completed","Suche Nummer oder Kunde":"Search number or customer","Alle Status":"All statuses","Alle Shops":"All shops","Nummer":"Number","Datum":"Date","Kunde":"Customer","Netto":"Net","Brutto":"Gross","Noch keine Einträge.":"No entries yet.","Nicht gefunden.":"Not found.","Fällig am":"Due date","Positionen":"Line items","Bezeichnung":"Description","Menge":"Quantity","Einheit":"Unit","Einzelpreis":"Unit price","Gesamt":"Total","Artikel hinzufügen …":"Add item …","Freie Position":"Custom line item","Text unter den Positionen":"Text below line items","Speichern":"Save","Drucken / PDF":"Print / PDF","In Auftragsbestätigung umwandeln":"Convert to order confirmation","In Rechnung umwandeln":"Convert to invoice","Lieferschein erstellen":"Create delivery note","Zahlung erfassen":"Record payment","Mahnung erstellen":"Create reminder","Gutschrift erstellen":"Create credit note","Stornieren":"Cancel","Kopieren":"Copy","Löschen":"Delete","Kunden":"Customers","Firma / Name":"Company / name","Ansprechpartner":"Contact person","PLZ Ort":"Postcode and city","Land":"Country","Kunde anlegen":"Add customer","Ort":"City","Umsatz":"Revenue","Artikel":"Items","Artikelnummer":"Item number","Preis netto":"Net price","Artikel anlegen":"Add item","Zahlungen":"Payments","Beleg":"Document","Art":"Type","Notiz":"Note","Betrag":"Amount","Exporte":"Exports","Belegliste als CSV (Testdaten)":"Document list as CSV (demo)","Firmenname":"Company name","Zahlungsziel (Tage)":"Payment terms (days)","Nummernkreis Rechnungen":"Invoice numbering","Weitere Bereiche":"Other areas","Keine Testeinträge. Wird mit der API-Anbindung gefüllt.":"No demo entries. Populated when the API is connected.","Kontakt":"Contact","Betreff":"Subject","Empfänger":"Recipient","Versandart":"Delivery method","Lieferant":"Supplier","Belegnummer":"Document number","Kategorie":"Category","Verwendungszweck":"Payment reference","Zugeordnet":"Assigned","Anzahl":"Count","Summe":"Total","Suche in Dokumenten":"Search documents"};
  Object.assign(EN, {"Vorlagen, aus denen automatisch Rechnungen entstehen (in der Testansicht ohne Automatik).":"Templates for recurring invoices (automation is disabled in this demo).","Text":"Text","Intervall":"Interval","Nächste":"Next","Betrag netto":"Net amount","USt-IdNr.":"VAT ID","USt %":"VAT %","USt":"VAT","Nr.":"No.","Preis":"Price","Shop / Briefpapier":"Shop / stationery","Umsatz nach Shop (Rechnungen, Gutschriften, Stornos)":"Revenue by shop (invoices, credit notes, cancellations)","DATEV-Export, Belegliste CSV und USt-Voranmeldung folgen mit der API-Anbindung.":"DATEV export, CSV document list and VAT returns are planned with the API connection.","Briefpapier und Belegeinstellungen je Shop liegen im Menü unter „Belege“ bzw. „Briefpapier“. Bankdaten werden hier bewusst nicht gespeichert.":"Shop stationery and document settings are available in the Receipts and Stationery sections. Bank details are not stored here.","Noch nicht eingerichtet. Mit API-Schlüssel ersetzen echte Daten diese Testdaten.":"Not configured yet. Real data can replace demo data when the API is connected.","Briefe und freie Schreiben an Kontakte.":"Letters and correspondence with contacts.","Abgeschlossene und archivierte Dokumente.":"Completed and archived documents.","Per E-Mail oder Post versendete Dokumente.":"Documents sent by email or post.","Eingangsrechnungen und Quittungen (Ausgaben).":"Incoming invoices and receipts (expenses).","Kontoumsätze mit offenen Rechnungen abgleichen. Bankdaten werden hier nicht gespeichert.":"Match bank transactions to open invoices. Bank details are not stored here.","Lastschriften und Überweisungsdateien.":"Direct debits and bank transfer files.","Kleinunternehmer (§ 19 UStG)":"Small business exemption (§ 19 UStG)","Zahlbar bis":"Payable by","Testdaten zurücksetzen?":"Reset demo data?","Testbeleg löschen?":"Delete demo document?","Gespeichert (nur in diesem Browser).":"Saved in this browser only."});
  function tr(text) { return lang === 'en' && EN[text] ? EN[text] : text; }
  function translateUI() {
    document.documentElement.lang = lang;
    if (lang !== 'en') return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) { var parent = node.parentElement; if (!parent || parent.closest('textarea,script,style,.paper,tbody td:not(:has(.st)):not(.doc-kind)')) return; var t = node.nodeValue.trim(); if (EN[t]) node.nodeValue = node.nodeValue.replace(t, EN[t]); else if (/^\+ .+ erstellen$/.test(t)) { var item=t.slice(2,-10); if(EN[item]) node.nodeValue='+ Create '+EN[item].toLowerCase(); } });
    root.querySelectorAll('[placeholder]').forEach(function(el){ if(EN[el.placeholder]) el.placeholder=EN[el.placeholder]; });
  }
  var SETTINGS = [
    ['layout','Layout','Briefpapier gestalten und Profile bearbeiten.','#briefpapier','Dokumentenbuilder1 öffnen'],
    ['vorlagen','Dokumentvorlagen','Vorlagen und ihre Einstellungen verwalten.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['nummern','Dokumentnummern','Der Nummernkreis kann als Testeinstellung hinterlegt werden; die automatische Nummernvergabe berücksichtigt dieses Muster derzeit noch nicht.','#einstellungen','Allgemeine Einstellungen öffnen'],
    ['berechnung','Dokumentberechnung','Vorgaben zur Berechnung können in den Belegeinstellungen gepflegt werden.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['belege','Belege','Eingangsbelege und Quittungen anzeigen.','#eingangsbelege','Belege öffnen'],
    ['kontakte','Kontakte','Kontakte der Testansicht verwalten.','#kunden','Kontakte öffnen'],
    ['artikel','Rechnungspositionen','Artikel und Leistungen der Testansicht verwalten.','#artikel','Artikel öffnen'],
    ['steuern','Steuersätze','Steuersätze sind aktuell bei den Artikeln und Positionen wählbar. Eine zentrale Verwaltung ist noch nicht eingerichtet.','#artikel','Artikel öffnen'],
    ['waehrung','Währung','Währung für neue Testdokumente wählen. Es findet keine Umrechnung statt.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['email','E-Mail-Einstellungen','E-Mail-Vorgaben können in den Belegeinstellungen gepflegt werden. Der Versand aus der Rechnungs-Testansicht ist noch nicht eingerichtet.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['archiv','Archiv','Testdokumente archivieren und wieder öffnen.','#archiv','Archiv öffnen'],
    ['loeschung','Automatisches Löschen','Automatische Löschregeln sind noch nicht eingerichtet.',null,null],
    ['bankabgleich','Bankabgleich','Die Testansicht bietet eine vorbereitete Übersicht; eine Bankverbindung ist nicht eingerichtet.','#bank','Bankabgleich öffnen'],
    ['inkasso','Inkasso','Eine Inkasso-Anbindung ist noch nicht eingerichtet.',null,null],
    ['sprache','Vorlagensprache','Sprachabhängige Belegeinstellungen können im bestehenden Einstellungen-Bereich gepflegt werden.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['sachkonten','Sachkonten','Eine Sachkontenverwaltung ist noch nicht eingerichtet.',null,null],
    ['textbausteine','Textbausteine','Dokumenttexte können in den Belegeinstellungen gepflegt werden.','../belege/einstellungen.php','Belegeinstellungen öffnen'],
    ['anhaenge','Dokumentenanhänge','Anhänge können direkt in einem Testdokument ergänzt und wieder heruntergeladen werden. Sie werden nicht mit dem PDF ausgegeben oder versendet.','#alle','Dokument auswählen']
  ];
  function settingsMenu(page) { return '<details class="settings-nav"'+(page.indexOf('setting-')===0?' open':'')+'><summary>Einstellungen <span aria-hidden="true">⌄</span></summary><div class="settings-links"><a href="#einstellungen">Allgemeine Einstellungen</a>'+SETTINGS.map(function(x){return '<a href="#setting-'+x[0]+'"'+(page==='setting-'+x[0]?' class="on"':'')+'>'+x[1]+'</a>';}).join('')+'</div></details>'; }
  function render() {
    var h = (location.hash || '#dashboard').slice(1).split('/');
    var page = h[0], arg = h[1];
    var navState; try { navState=JSON.parse(localStorage.getItem('smk-rechnungen-nav') || 'null'); } catch(e) { navState=null; }
    var nav = NAV.map(function (g, idx) { var open=navState ? navState.indexOf(idx)!==-1 || (g[0]==='System' && page.indexOf('setting-')===0) : g[1].some(function(i){return i[0]===page;}) || (g[0]==='System' && page.indexOf('setting-')===0); return '<details class="nav-group" data-group="'+idx+'"'+(open?' open':'')+'><summary><span>'+g[0]+'</span><span class="chevron" aria-hidden="true">⌄</span></summary><div class="nav-items">'+g[1].map(function (i) { if (i[0] === 'einstellungen') return settingsMenu(page); return '<a href="#' + i[0] + '" class="' + (i[0] === page ? 'on' : '') + '"><span class="nav-icon" aria-hidden="true">' + (i[0]==='dashboard'?'▦':'·') + '</span>' + i[1] + '</a>'; }).join('')+'</div></details>'; }).join('');
    var chosen = SETTINGS.filter(function(x){return page === 'setting-'+x[0];})[0];
    var body = page === 'setting-nummern' ? numberSettings() : page === 'setting-textbausteine' ? textSettings() : page === 'setting-steuern' ? taxSettings() : page === 'setting-waehrung' ? currencySettings() : page === 'setting-vorlagen' ? templatesSettings() : page === 'setting-loeschung' ? retentionSettings() : page === 'setting-sachkonten' ? ledgerSettings() : page === 'setting-email' ? emailSettings() : page === 'setting-berechnung' ? calculationSettings() : chosen ? settingsPage(chosen) : TYPES[page] ? (arg ? docView(page, arg) : docList(page)) : (PAGES[page] || PAGES.dashboard)(arg);
    root.innerHTML = '<div class="shell"><nav class="side" aria-label="Navigation"><div class="brand"><span> E </span> EasySmartek</div><button class="p side-new" data-new="rechnungen">+ Rechnung erstellen</button>' + nav + '<button type="button" id="collapse-all" class="collapse-all">Alle einklappen</button></nav><main><div class="topline"><div><strong>' + (page === 'dashboard' ? 'Willkommen zurück, Mathias' : 'EasySmartek') + '</strong><small>' + (page === 'dashboard' ? 'Hier ist dein Überblick für heute.' : '') + '</small></div><label class="language">' + (lang==='de'?'Sprache':'Language') + ' <select id="language" aria-label="Language / Sprache"><option value="de"'+(lang==='de'?' selected':'')+'>Deutsch</option><option value="en"'+(lang==='en'?' selected':'')+'>English</option></select></label></div><div class="test">Testversion: Testrechnungen erstellen und über „Drucken / PDF“ als PDF speichern. Daten bleiben in diesem Browser; keine Verbindung zu easybill.</div>' + body + '</main></div>';
    translateUI();
    bind(page, arg);
    if(page==='briefpapier' && window.EasySmartekBuilderPreview && window.EasySmartekBuilderControls){var controls=window.EasySmartekBuilderControls.attach(root.querySelector('#builder-background-controls'),getBuilderBackground,saveBuilderBackground);window.EasySmartekBuilderPreview.attach(root.querySelector('.stationery-frame'),controls.selectProfile);}
    if (TYPES[page] && arg && typeof EasySmartekPaginate === 'function') renderProfileSheets(page, arg);
    function saveNav(){var open=[]; root.querySelectorAll('.nav-group').forEach(function(group){if(group.open) open.push(+group.dataset.group);}); try {localStorage.setItem('smk-rechnungen-nav',JSON.stringify(open));} catch(e) {}}
    root.querySelectorAll('.nav-group').forEach(function(group){group.addEventListener('toggle',saveNav);});
    document.getElementById('collapse-all').onclick=function(){root.querySelectorAll('.nav-group').forEach(function(group){group.open=false;}); saveNav();};
    document.getElementById('language').onchange = function(){ lang=this.value; localStorage.setItem('smk-rechnungen-language',lang); render(); };
    var search=document.getElementById('dashboard-search'); if(search) search.oninput=function(){ var q=this.value.toLowerCase(); root.querySelectorAll('.dashboard-docs tbody tr').forEach(function(r){r.hidden=r.textContent.toLowerCase().indexOf(q)<0;}); };
  }

  function calculationSettings() {
    var mode=db.einst.preisart==='brutto'?'brutto':'netto';
    return '<h1>Dokumentberechnung</h1><div class="card settings-panel"><p>Vorgabe für neue Testdokumente. Bestehende Dokumente behalten ihre bisherige Berechnungsart. Bei neuen Dokumenten werden Netto und Steuer je Position auf Cent gerundet.</p><label class="f"><span>Preise eingeben als</span><select id="calc-default"><option value="netto"'+(mode==='netto'?' selected':'')+'>Nettopreise</option><option value="brutto"'+(mode==='brutto'?' selected':'')+'>Bruttopreise</option></select></label><button class="p" id="calc-save">Berechnung speichern</button><p id="calc-message" class="mut" role="status"></p><p class="mut">Diese Testberechnung ist keine produktive Buchhaltungs- oder Steuerlösung.</p></div>';
  }
  function emailSettings() {
    var e=db.einst.emailVorlage||{};
    return '<h1>E-Mail-Einstellungen</h1><div class="card settings-panel"><p>Betreff und Nachricht für Entwürfe im eigenen Mailprogramm. Platzhalter: {nummer}, {kunde}, {dokument}. Das Mailprogramm wählt das Absenderkonto; ein automatischer Versand ist nicht eingerichtet.</p><label class="f"><span>Betreff</span><input id="email-subject" maxlength="150" value="'+esc(e.betreff||'')+'"></label><label class="f"><span>Nachricht</span><textarea id="email-body" rows="6" maxlength="4000">'+esc(e.text||'')+'</textarea></label><button class="p" id="email-save">E-Mail-Vorlage speichern</button><p class="mut" id="email-message" role="status"></p></div>';
  }
  function emailDraftLink(d,k) {
    var email=String(k.email||'').trim(), e=db.einst.emailVorlage||{};
    if(!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email) || (!e.betreff && !e.text))return '';
    function fill(template){return String(template||'').replace(/\{nummer\}/g,d.nr).replace(/\{kunde\}/g,k.name).replace(/\{dokument\}/g,TYPES[d.type].one);}
    var href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent(fill(e.betreff))+'&body='+encodeURIComponent(fill(e.text));
    return '<a class="settings-action" href="'+esc(href)+'">E-Mail-Entwurf im Mailprogramm öffnen</a>';
  }
  function ledgerOptions(selected) {
    var items=Array.isArray(db.einst.sachkonten)?db.einst.sachkonten:[];var value=selected==null?'':String(selected);
    var found=items.some(function(x){return x.code===value;});
    return '<option value="">Kein Sachkonto</option>'+(value&&!found?'<option value="'+esc(value)+'" selected>'+esc(value)+' (nicht mehr in Liste)</option>':'')+items.map(function(x){return '<option value="'+esc(x.code)+'"'+(x.code===value?' selected':'')+'>'+esc(x.code+' · '+x.name)+'</option>';}).join('');
  }
  function ledgerSettings() {
    var list=Array.isArray(db.einst.sachkonten)?db.einst.sachkonten:[];
    return '<h1>Sachkonten</h1><div class="card settings-panel"><p>Konten für Testartikel und Testpositionen. Die Zuordnung wird nicht an eine Buchhaltung übertragen.</p><label class="f"><span>Kontonummer</span><input id="ledger-code" maxlength="30"></label><label class="f"><span>Bezeichnung</span><input id="ledger-name" maxlength="100"></label><button class="p" id="ledger-add">Sachkonto hinzufügen</button><p class="mut" id="ledger-message" role="status"></p></div><div class="card"><h2>Gespeicherte Sachkonten</h2>'+(list.length?list.map(function(x,i){return '<div class="bar"><strong>'+esc(x.code)+' · '+esc(x.name)+'</strong><button type="button" data-ledger-remove="'+i+'">Entfernen</button></div>';}).join(''):'<p class="mut">Noch keine Sachkonten vorhanden.</p>')+'</div>';
  }
  function retentionSettings() {
    var r=db.einst.aufbewahrung||{}, days=Number.isSafeInteger(r.tage)?r.tage:365, candidates=EasySmartekSettingsCore.expiredArchiveIds(db.docs,days,Date.now()).filter(function(id){return !db.zahlungen.some(function(z){return z.doc===id;});});
    return '<h1>Automatisches Löschen</h1><div class="card settings-panel"><p>Nur für Testdaten in diesem Browser: Archivierte Testdokumente mit bekanntem Archivierungsdatum können nach Ablauf der Frist automatisch gelöscht werden. Dokumente mit erfassten Zahlungen werden ausgelassen.</p><label class="f"><span>Aufbewahrung nach Archivierung (Tage)</span><input id="retention-days" type="number" min="1" max="3650" step="1" value="'+days+'"></label><label><input id="retention-enabled" type="checkbox"'+(r.aktiv?' checked':'')+'> Automatisches Löschen aktivieren</label><p>Aktuell wären '+candidates.length+' archivierte Testdokumente betroffen. Löschungen sind nicht rückgängig zu machen. Die Prüfung erfolgt beim Öffnen und danach stündlich, solange diese Testansicht geöffnet ist.</p><button class="p" id="retention-save">Einstellung speichern</button><p class="mut" id="retention-message" role="status"></p></div>';
  }
  function runRetention() {
    var r=db.einst.aufbewahrung;if(!r || r.aktiv!==true)return;
    try {
      var raw=localStorage.getItem(KEY); if(!raw || raw!==JSON.stringify(db))return;
      var ids=EasySmartekSettingsCore.expiredArchiveIds(db.docs,r.tage,Date.now()).filter(function(id){return !db.zahlungen.some(function(z){return z.doc===id;});});
      if(!ids.length)return;
      var copy=Object.assign({},db,{docs:db.docs.filter(function(d){return ids.indexOf(d.id)<0;})});
      localStorage.setItem(KEY,JSON.stringify(copy));db=copy;render();
    } catch(e) { console.error('Automatisches Löschen nicht durchgeführt:',e); }
  }
  function templatesSettings() {
    var list=Array.isArray(db.einst.vorlagen)?db.einst.vorlagen:[];
    return '<h1>Dokumentvorlagen</h1><div class="card settings-panel"><p>Vorlagen für Testdokumente: Name, Dokumentart und Standardtext. Sie werden bei Bedarf im Dokument übernommen und nur in diesem Browser gespeichert. Das Briefpapier wird separat im Dokumentenbuilder verwaltet.</p><label class="f"><span>Name</span><input id="tpl-name" maxlength="100"></label><label class="f"><span>Dokumentart</span><select id="tpl-type">'+Object.keys(TYPES).map(function(k){return '<option value="'+k+'">'+esc(TYPES[k].one)+'</option>';}).join('')+'</select></label><label class="f"><span>Standardtext</span><textarea id="tpl-text" rows="4" maxlength="4000"></textarea></label><button class="p" id="tpl-add">Vorlage hinzufügen</button><p class="mut" id="tpl-message" role="status"></p></div><div class="card"><h2>Gespeicherte Vorlagen</h2>'+(list.length?list.map(function(x,i){return '<div class="bar"><strong>'+esc(x.name)+'</strong><span>'+esc((TYPES[x.type]||{}).one||x.type)+'</span><button type="button" data-tpl-remove="'+i+'">Entfernen</button></div>';}).join(''):'<p class="mut">Noch keine Vorlagen vorhanden.</p>')+'</div>';
  }
  function currencySettings() {
    var code=['EUR','USD','GBP','CHF'].indexOf(db.einst.waehrung)>=0?db.einst.waehrung:'EUR';
    return '<h1>Währung</h1><div class="card settings-panel"><p>Standardwährung für neue Testdokumente. Bestehende Belege behalten ihre eigene Währung. Es findet keine Umrechnung statt.</p><label class="f"><span>Standardwährung</span><select id="currency-default">'+['EUR','USD','GBP','CHF'].map(function(c){return '<option value="'+c+'"'+(c===code?' selected':'')+'>'+c+'</option>';}).join('')+'</select></label><button class="p" id="currency-save">Standard speichern</button><p class="mut" id="currency-message" role="status"></p></div>';
  }
  function getRates(extra) {
    var rates=Array.isArray(db.einst.steuersaetze)&&db.einst.steuersaetze.length?db.einst.steuersaetze.slice():[19,7,0];
    if(extra!==undefined && Number.isFinite(+extra) && rates.indexOf(+extra)===-1)rates.push(+extra);
    return rates;
  }
  function taxSettings() {
    return '<h1>Steuersätze</h1><div class="card settings-panel"><p>Steuersätze für neue Artikel und Positionen in der Testansicht. Bereits gespeicherte Positionen behalten ihren bisherigen Satz.</p><label class="f"><span>Sätze in Prozent, getrennt durch Semikolon</span><input id="tax-rates" value="'+esc(getRates().join('; '))+'"></label><button class="p" id="tax-save">Steuersätze speichern</button><p class="mut" id="tax-message" role="status"></p><p class="mut">Die steuerliche Behandlung muss für jeden Geschäftsvorgang geprüft werden. Diese Einstellung wird nur in diesem Browser gespeichert.</p></div>';
  }
  function textSettings() {
    var blocks=Array.isArray(db.einst.textbausteine)?db.einst.textbausteine:[];
    return '<h1>Textbausteine</h1><div class="card settings-panel"><p>Textbausteine für Testdokumente. Sie werden nur in diesem Browser gespeichert.</p><label class="f"><span>Bezeichnung</span><input id="tb-name" maxlength="100"></label><label class="f"><span>Text</span><textarea id="tb-text" maxlength="4000" rows="4"></textarea></label><button class="p" id="tb-add">Textbaustein hinzufügen</button><p id="tb-message" class="mut" role="status"></p></div><div class="card"><h2>Gespeicherte Textbausteine</h2>'+(blocks.length?blocks.map(function(b,i){return '<div class="bar"><strong>'+esc(b.name)+'</strong><button type="button" data-block-remove="'+i+'">Entfernen</button></div><p>'+esc(b.text)+'</p>';}).join(''):'<p class="mut">Noch keine Textbausteine vorhanden.</p>')+'</div>';
  }
  function numberSettings() {
    var next=Number.isSafeInteger(db.einst.naechsteRechnungsnummer)?db.einst.naechsteRechnungsnummer:1;
    var preview; try { preview=EasySmartekSettingsCore.nextNumber(db.einst.nummernkreis, TODAY.slice(0,4), next, db.docs.map(function(d){return d.nr;})).number; } catch(e) { preview=e.message; }
    return '<h1>Dokumentnummern</h1><div class="card settings-panel"><p>Nummernkreis für neue Testrechnungen in diesem Browser. Bestehende Nummern bleiben erhalten; bereits vergebene Nummern werden übersprungen.</p><label class="f"><span>Muster (Platzhalter {JAHR} und {NR})</span><input id="num-pattern" value="'+esc(db.einst.nummernkreis)+'" maxlength="80"></label><label class="f"><span>Nächste laufende Nummer</span><input id="num-next" type="number" min="1" max="99999999" step="1" value="'+next+'"></label><p>Vorschau: <strong>'+esc(preview)+'</strong></p><button class="p" id="num-save">Nummernkreis speichern</button><p class="mut" id="num-message" role="status"></p><p class="mut">Die Nummernvergabe ist nur für die lokale Testansicht gedacht und nicht geräteübergreifend synchronisiert.</p></div>';
  }
  function settingsPage(item) {
    var link = item[3] ? (item[3].charAt(0)==='#' ? '<a class="settings-action" href="'+item[3]+'">'+item[4]+'</a>' : '<a class="settings-action" href="'+item[3]+'" target="_blank" rel="noopener">'+item[4]+' ↗</a>') : '';
    return '<h1>'+item[1]+'</h1><div class="card settings-panel"><p>'+item[2]+'</p>'+link+'<p class="mut">Die Rechnungsansicht verwendet Testdaten. Belegeinstellungen und Briefpapier werden getrennt verwaltet und sind nicht automatisch mit den Testrechnungen verbunden.</p></div>';
  }
  function docList(type) {
    var T = TYPES[type];
    var rows = db.docs.filter(function (d) { return d.type === type && !d.archiviert; }).sort(function (a, b) { return b.datum < a.datum ? -1 : 1; });
    return '<h1>' + T.label + '</h1><div class="bar"><button class="p" data-new="' + type + '">+ ' + T.one + ' erstellen</button>' +
      '<input id="q" placeholder="Suche Nummer oder Kunde"><select id="fs"><option value="">Alle Status</option>' + T.st.map(function (s) { return '<option value="' + s + '">' + STL[s] + '</option>'; }).join('') + '</select>' +
      '<select id="fshop"><option value="">Alle Shops</option>' + SHOPS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="card" style="padding:0"><table><thead><tr><th>Nummer</th><th>Datum</th><th>Kunde</th><th>Shop</th><th>Status</th><th class="r">Netto</th><th class="r">Brutto</th></tr></thead><tbody id="rows">' +
      rows.map(function (d) { var t = total(d); return '<tr class="click" data-go="#' + type + '/' + d.id + '" data-s="' + d.status + '" data-shop="' + esc(d.shop) + '" data-q="' + esc((d.nr + ' ' + kunde(d.kunde).name).toLowerCase()) + '"><td>' + esc(d.nr) + '</td><td>' + dmy(d.datum) + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(d.shop) + '</td><td>' + st(d.status) + '</td><td class="r">' + eur(t.netto, d.waehrung) + '</td><td class="r">' + eur(t.brutto, d.waehrung) + '</td></tr>'; }).join('') +
      '</tbody></table>' + (rows.length ? '' : '<p class="mut" style="padding:12px">Noch keine Einträge.</p>') + '</div>';
  }

  function profilePanel(d) {
    var options='<option value="">Kein Profil</option>';
    var found=profileState.profiles.some(function(p){return p.id===d.profilId;});
    if(d.profilId&&!found)options+='<option value="'+esc(d.profilId)+'" selected>Gespeichertes Profil (noch nicht geladen)</option>';
    options+=profileState.profiles.map(function(p){return '<option value="'+esc(p.id)+'"'+(p.id===d.profilId?' selected':'')+'>'+esc(p.name)+'</option>';}).join('');
    var config=(db.einst.briefpapierDaten||{})[d.profilId]||{}, keys=[['issuer.address.street','Straße'],['issuer.address.postalCode','PLZ'],['issuer.address.city','Ort'],['issuer.owner','Inhaber'],['brand.phone','Telefon'],['brand.email','E-Mail'],['brand.website','Website']];
    var form=d.profilId?'<div class="invoice-data-grid">'+keys.map(function(k){return '<label class="f"><span>'+esc(k[1])+'</span><input data-stationery-value="'+k[0]+'" value="'+esc((config.values||{})[k[0]]||'')+'"></label>';}).join('')+[0,1,2,3].map(function(i){return '<label class="f"><span>Fußspalte '+(i+1)+'</span><textarea data-stationery-column="'+i+'">'+esc((config.columns||[])[i]||'')+'</textarea></label>';}).join('')+'</div><button type="button" id="stationery-data-save">Briefpapierdaten speichern</button>':'';
    var chosen=profileState.profiles.filter(function(p){return p.id===d.profilId;})[0], bg=(config.backgrounds||{});
    if(chosen && chosen.profile.background==='image')form+='<fieldset><legend>Briefpapierbild als Hintergrund</legend><p class="mut">PNG oder JPEG bis 500 KB pro Bild. Die Bilder werden auf A4 gestreckt und nur in diesem Browser gespeichert. Ohne eigenes Bild für Folgeseiten wird das Bild der ersten Seite verwendet. Änderungen anschließend mit „Briefpapierdaten speichern“ übernehmen.</p><label class="f"><span>Bild für Seite 1</span><input id="bg-first" type="file" accept="image/png,image/jpeg"></label><p id="bg-first-status" class="mut">'+(bg.first?'Bild gespeichert.':'Noch kein Bild gespeichert.')+'</p><button type="button" id="bg-first-remove">Bild für Seite 1 entfernen</button><label class="f"><span>Bild für Folgeseiten (optional)</span><input id="bg-next" type="file" accept="image/png,image/jpeg"></label><p id="bg-next-status" class="mut">'+(bg.next?'Bild gespeichert.':'Bild von Seite 1 wird verwendet.')+'</p><button type="button" id="bg-next-remove">Bild für Folgeseiten entfernen</button></fieldset>';
    return '<div class="card"><h2>Briefpapier in der Testvorschau</h2><p class="mut">Briefpapier-Vorlage oder gespeichertes Builder-Profil für die Vorschau auswählen. Angaben und Fußspalten werden nur in diesem Browser gespeichert; leere Felder bleiben leer. Bankdaten können später ergänzt werden.</p><div class="bar"><button id="profiles-load" type="button">Vorlagen aktualisieren</button><label for="profile-select">Profil</label><select id="profile-select">'+options+'</select></div><p class="mut" id="profiles-message" role="status">'+(profileState.loaded?(profileState.profiles.length?'Vorlagen geladen.':'Keine Vorlagen vorhanden.'):'Vorlagen werden geladen …')+'</p>'+form+'</div>';
  }
  function selectedProfileMarkup(d) {
    var row=profileState.profiles.filter(function(p){return p.id===d.profilId;})[0];if(!row)return '';
    return '<div class="stationery-layer" aria-hidden="true">'+EasySmartekSettingsCore.stationeryLayer(row.profile,row.assets,{'brand.name':d.shop})+'</div>';
  }
  function renderProfileSheets(type,id) {
    var d=db.docs.filter(function(x){return x.id===+id;})[0],host=document.getElementById('invoice-pages');if(!d||!d.profilId||!host)return;
    var row=profileState.profiles.filter(function(x){return x.id===d.profilId;})[0];
    if(!row){host.textContent='Bitte gespeicherte Profile laden, um die Rechnung mit Briefpapier anzuzeigen.';return;}
    var cfg=(db.einst.briefpapierDaten||{})[d.profilId]||{}, values=Object.assign({'brand.name':d.shop,'issuer.address.street':'','issuer.address.postalCode':'','issuer.address.city':'','issuer.owner':'','brand.phone':'','brand.email':'','brand.website':''},cfg.values||{}),k=kunde(d.kunde),t=total(d);
    var totals=[['Netto',eur(t.netto,d.waehrung)]];Object.keys(t.ust).forEach(function(rate){totals.push(['zzgl. '+rate+' % USt.',eur(t.ust[rate],d.waehrung)]);});totals.push(['Gesamt',eur(t.brutto,d.waehrung)]);
    var model={company:db.einst.firma,customer:k.name,contact:k.person||'',city:k.ort||'',title:TYPES[type].one,number:d.nr,date:dmy(d.datum),items:d.pos.map(function(x){return {text:x.text,quantity:x.menge+' '+x.einheit,price:eur(x.preis,d.waehrung),total:eur(x.menge*x.preis,d.waehrung)};}),totals:totals,due:type==='rechnungen'?'Zahlbar bis '+dmy(d.faellig)+'.':'',text:d.text};
    try{EasySmartekPaginate(host,row.profile,row.assets,values,cfg.columns||[],model,EasySmartekSettingsCore.stationeryLayer,cfg.backgrounds||{});host.dataset.ready='true';}catch(e){host.textContent='Die Seiten konnten nicht erstellt werden: '+e.message;host.dataset.ready='false';}
  }
  function attachmentPanel(d) {
    var a=Array.isArray(d.anhaenge)?d.anhaenge:[];
    return '<div class="card"><h2>Dokumentenanhänge</h2><p class="mut">PDF-, PNG- oder JPEG-Dateien bis 500 KB pro Datei; bis zu drei Anhänge. Nur in diesem Browser gespeichert, nicht Bestandteil des PDF-Ausdrucks und kein Versand.</p><input id="attach-file" type="file" accept="application/pdf,image/png,image/jpeg"><p id="attach-message" class="mut" role="status"></p>'+(a.length?a.map(function(x,i){return '<div class="bar"><span>'+esc(x.name)+'</span><button type="button" data-attach-download="'+i+'">Herunterladen</button><button type="button" data-attach-remove="'+i+'">Entfernen</button></div>';}).join(''):'<p class="mut">Keine Anhänge vorhanden.</p>')+'</div>';
  }
  function docView(type, id) {
    var d = db.docs.filter(function (x) { return x.id === +id; })[0];
    if (!d) return '<p>Nicht gefunden.</p>';
    var T = TYPES[type], t = total(d), k = kunde(d.kunde);
    var pos = d.pos.map(function (p, i) { return '<tr class="pos" data-i="' + i + '"><td><input data-k="text" value="' + esc(p.text) + '"></td><td style="width:70px"><input data-k="menge" type="number" step="any" value="' + p.menge + '"></td><td style="width:60px"><input data-k="einheit" value="' + esc(p.einheit) + '"></td><td style="width:95px"><input data-k="preis" type="number" step="0.01" value="' + p.preis + '"></td><td style="width:70px"><select data-k="ust">' + getRates(p.ust).map(function (u) { return '<option' + (+p.ust === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></td><td><select data-k="konto">' + ledgerOptions(p.konto) + '</select></td><td class="r">' + eur(p.menge * p.preis, d.waehrung) + '</td><td><button class="l" data-del="' + i + '">✕</button></td></tr>'; }).join('');
    var ustRows = Object.keys(t.ust).map(function (u) { return '<tr><td>zzgl. ' + u + ' % USt.</td><td class="r">' + eur(t.ust[u], d.waehrung) + '</td></tr>'; }).join('');
    var form = profilePanel(d) + '<div class="card"><div class="row"><label class="f"><span>Kunde</span><select id="dk">' + db.kunden.map(function (c) { return '<option value="' + c.id + '"' + (c.id === +d.kunde ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>Shop / Briefpapier</span><select id="dshop">' + SHOPS.map(function (s) { return '<option' + (s === d.shop ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row"><label class="f"><span>Nummer</span><input id="dnr" value="' + esc(d.nr) + '"></label><label class="f"><span>Datum</span><input id="ddat" type="date" value="' + d.datum + '"></label><label class="f"><span>Fällig am</span><input id="dfae" type="date" value="' + d.faellig + '"></label>' +
      '<label class="f"><span>Währung (keine Umrechnung von Preisen oder Zahlungen)</span><select id="dcurrency">' + ['EUR','USD','GBP','CHF'].map(function(c){return '<option value="'+c+'"'+(c===(d.waehrung||'EUR')?' selected':'')+'>'+c+'</option>';}).join('') + '</select></label><label class="f"><span>Status</span><select id="dst">' + T.st.map(function (s) { return '<option value="' + s + '"' + (s === d.status ? ' selected' : '') + '>' + STL[s] + '</option>'; }).join('') + '</select></label></div></div>' +
      (d.berechnungVersion===2 ? '<div class="card"><label class="f"><span>Preisart (ohne Umrechnung)</span><select id="d-price-mode"><option value="netto"'+(d.preisart!=='brutto'?' selected':'')+'>Netto</option><option value="brutto"'+(d.preisart==='brutto'?' selected':'')+'>Brutto</option></select></label><p class="mut">Artikelpreise werden als Zahlen übernommen; es erfolgt keine automatische Umrechnung.</p></div>' : '<p class="mut">Bestandsdokument: bisherige Berechnung bleibt erhalten.</p>') +
      '<div class="card"><h2>Positionen</h2><table><thead><tr><th>Bezeichnung</th><th>Menge</th><th>Einheit</th><th>Einzelpreis</th><th>USt %</th><th>Sachkonto</th><th class="r">Gesamt</th><th></th></tr></thead><tbody>' + pos + '</tbody></table>' +
      '<div class="bar" style="margin-top:8px"><select id="addart"><option value="">Artikel hinzufügen …</option>' + db.artikel.map(function (a) { return '<option value="' + a.id + '">' + esc(a.nr + ' · ' + a.name) + '</option>'; }).join('') + '</select><button id="addfree">Freie Position</button></div>' +
      '<table class="sum" style="max-width:320px;margin-left:auto"><tr><td>Netto</td><td class="r">' + eur(t.netto, d.waehrung) + '</td></tr>' + ustRows + '<tr class="t"><td>Gesamt</td><td class="r">' + eur(t.brutto, d.waehrung) + '</td></tr></table></div>' +
      ((db.einst.vorlagen||[]).some(function(x){return x.type===type;}) ? '<div class="card"><div class="bar"><label for="tpl-select">Dokumentvorlage (Standardtext)</label><select id="tpl-select">'+db.einst.vorlagen.map(function(x,i){return x.type===type?'<option value="'+i+'">'+esc(x.name)+'</option>':'';}).join('')+'</select><button type="button" id="tpl-apply">Standardtext übernehmen</button></div><p class="mut">Ersetzt den Text unter den Positionen. Briefpapier bleibt unverändert.</p></div>' : '') +
      '<div class="card"><label class="f"><span>Text unter den Positionen</span><textarea id="dtext" rows="3">' + esc(d.text) + '</textarea></label>' + ((db.einst.textbausteine||[]).length ? '<div class="bar"><label for="tb-select">Textbaustein</label><select id="tb-select">' + db.einst.textbausteine.map(function(b,i){return '<option value="'+i+'">'+esc(b.name)+'</option>';}).join('') + '</select><button type="button" id="tb-insert">Text einfügen</button></div>' : '') + '</div>' + attachmentPanel(d);
    var paper = '<div class="paper">' + selectedProfileMarkup(d) + '<div style="text-align:right;font-weight:700;font-size:11px">' + esc(d.shop) + '</div><div class="snd" style="margin-top:28px">' + esc(db.einst.firma) + '</div><div>' + esc(k.name) + '<br>' + esc(k.person || '') + '<br>' + esc(k.ort || '') + '</div>' +
      '<h3>' + esc(T.one) + ' ' + esc(d.nr) + '</h3><div style="text-align:right">Datum: ' + dmy(d.datum) + '</div><table><thead><tr><th>Pos.</th><th>Bezeichnung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Gesamt</th></tr></thead><tbody>' +
      d.pos.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.text) + '</td><td class="r">' + p.menge + ' ' + esc(p.einheit) + '</td><td class="r">' + eur(p.preis, d.waehrung) + '</td><td class="r">' + eur(p.menge * p.preis, d.waehrung) + '</td></tr>'; }).join('') +
      '</tbody></table><table class="sum" style="width:55%;margin-left:auto"><tr><td>Netto</td><td class="r">' + eur(t.netto, d.waehrung) + '</td></tr>' + ustRows + '<tr class="t"><td>Gesamt</td><td class="r">' + eur(t.brutto, d.waehrung) + '</td></tr></table>' +
      (type === 'rechnungen' ? '<p>Zahlbar bis ' + dmy(d.faellig) + '.</p>' : '') + '<p>' + esc(d.text) + '</p><div class="ft">Testdokument – Fußzeile kommt später aus dem Briefpapier-Profil des Shops.</div></div>';
    if(d.profilId) paper='<div class="invoice-pages" id="invoice-pages"><p>Gespeichertes Briefpapierprofil laden …</p></div>';
    var actions = '<button class="p" id="dsave">Speichern</button><button id="dprint">Drucken / PDF</button>' + emailDraftLink(d,k) +
      (type === 'angebote' ? '<button data-conv="auftraege">In Auftragsbestätigung umwandeln</button><button data-conv="rechnungen">In Rechnung umwandeln</button>' : '') +
      (type === 'auftraege' ? '<button data-conv="lieferscheine">Lieferschein erstellen</button><button data-conv="rechnungen">Rechnung erstellen</button>' : '') +
      (type === 'rechnungen' ? '<button id="dpay">Zahlung erfassen</button><button data-conv="mahnungen">Mahnung erstellen</button><button data-conv="gutschriften">Gutschrift erstellen</button><button data-conv="stornos">Stornieren</button>' : '') +
      '<button id="dcopy">Kopieren</button><button id="darchive">' + (d.archiviert ? 'Aus Archiv zurückholen' : 'Archivieren') + '</button><button id="ddel">Löschen</button>';
    return '<div class="bar"><a href="#' + type + '">← ' + T.label + '</a></div><h1>' + esc(T.one) + ' ' + esc(d.nr) + ' ' + st(d.status) + '</h1><div class="bar">' + actions + '<span id="msg" class="mut"></span></div><div class="grid2"><div>' + form + '</div><div>' + paper + '</div></div>';
  }

  function newDoc(type, from) {
    if(from){try{EasySmartekSettingsCore.calculate(from.pos,from.preisart==='brutto'?'brutto':'netto',1);}catch(e){alert('Das Testdokument kann wegen ungültiger Mengen, Preise oder Steuersätze nicht übernommen werden.');return;}}
    var cnt = db.docs.filter(function (d) { return d.type === type; }).length + 1;
    var nr = TYPES[type].pre + '-' + TODAY.slice(0, 4) + '-' + String(cnt).padStart(4, '0');
    if (type === 'rechnungen') {
      try { var allocation=EasySmartekSettingsCore.nextNumber(db.einst.nummernkreis, TODAY.slice(0,4), Number.isSafeInteger(db.einst.naechsteRechnungsnummer)?db.einst.naechsteRechnungsnummer:1, db.docs.map(function(x){return x.nr;})); nr=allocation.number; db.einst.naechsteRechnungsnummer=allocation.next; }
      catch(e) { alert('Nummernkreis prüfen: '+e.message); return; }
    }
    var d = { id: ++db.nextId, type: type, nr: nr, kunde: from ? from.kunde : db.kunden[0].id, shop: from ? from.shop : SHOPS[0], datum: TODAY, faellig: addDays(TODAY, db.einst.zahlungsziel), waehrung: from ? (from.waehrung || 'EUR') : (['EUR','USD','GBP','CHF'].indexOf(db.einst.waehrung)>=0 ? db.einst.waehrung : 'EUR'), berechnungVersion:2, preisart:from ? (from.preisart || 'netto') : (db.einst.preisart === 'brutto' ? 'brutto' : 'netto'), profilId:from ? (from.profilId || '') : '', status: 'entwurf', text: from ? 'Bezug: ' + from.nr : '', pos: from ? JSON.parse(JSON.stringify(from.pos)) : [] };
    db.docs.push(d); save(); location.hash = '#' + type + '/' + d.id;
  }

  var PAGES = {
    dashboard: function () {
      var re=db.docs.filter(function(d){return d.type==='rechnungen' && (!d.waehrung || d.waehrung==='EUR');});
      var sum=function(f){return re.filter(f).reduce(function(a,d){return a+total(d).brutto;},0);};
      var month=TODAY.slice(0,7);
      var rows=db.docs.filter(function(d){return !d.archiviert;}).sort(function(a,b){return b.datum.localeCompare(a.datum);}).slice(0,8).map(function(d){return '<tr class="click" data-go="#'+d.type+'/'+d.id+'"><td class="doc-kind"><span class="doc-icon">▤</span><span>'+esc(TYPES[d.type].one)+'<br><b>'+esc(d.nr)+'</b></span></td><td>'+esc(kunde(d.kunde).name)+'</td><td>'+dmy(d.datum)+'</td><td>'+st(d.status)+'</td><td class="r"><b>'+eur(total(d).brutto, d.waehrung)+'</b></td></tr>';}).join('');
      return '<div class="workspace"><div class="workspace-nav"><span>Arbeitsbereich</span></div><div class="kpis"><div class="kpi"><span>Offene Rechnungen (EUR)</span><b>'+eur(sum(function(d){return d.status==='offen';}))+'</b></div><div class="kpi"><span>Überfällig (EUR)</span><b>'+eur(sum(function(d){return d.status==='ueberfaellig';}))+'</b></div><div class="kpi"><span>Umsatz diesen Monat (brutto, EUR)</span><b>'+eur(sum(function(d){return d.datum.slice(0,7)===month&&d.status!=='entwurf';}))+'</b></div><div class="kpi"><span>Entwürfe</span><b>'+db.docs.filter(function(d){return d.type==='rechnungen'&&d.status==='entwurf';}).length+'</b></div></div><section class="task-area"><h2>Aufgaben</h2><p class="mut">Aktuell gibt es keine Aufgabenübersicht.</p></section><section class="dashboard-docs"><div class="section-head"><h2>Zuletzt bearbeitete Dokumente</h2><div class="bar"><a class="subtle-link" href="#alle">Alle Dokumente ansehen</a><button class="p" data-new="rechnungen">+ Rechnung erstellen</button></div></div><label class="search-label"><span class="sr-only">Suche in Dokumenten</span><input id="dashboard-search" placeholder="Suche in Dokumenten"></label><div class="table-scroll"><table><tbody>'+rows+'</tbody></table></div></section><div class="bar bottom-actions"><button data-new="angebote">+ Angebot erstellen</button><button id="reset">Testdaten zurücksetzen</button></div></div>';
    },
    wiederkehrend: function () {
      return '<h1>Wiederkehrende Dokumente</h1><p class="mut">Vorlagen, aus denen automatisch Rechnungen entstehen (in der Testansicht ohne Automatik).</p><div class="card" style="padding:0"><table><thead><tr><th>Kunde</th><th>Shop</th><th>Text</th><th>Intervall</th><th>Nächste</th><th class="r">Betrag netto</th></tr></thead><tbody>' +
        db.wiederkehrend.map(function (w) { return '<tr><td>' + esc(kunde(w.kunde).name) + '</td><td>' + esc(w.shop) + '</td><td>' + esc(w.text) + '</td><td>' + esc(w.intervall) + '</td><td>' + dmy(w.naechste) + '</td><td class="r">' + eur(w.betrag) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    kunden: function () {
      return '<h1>Kunden</h1><div class="card"><div class="row"><label class="f"><span>Firma / Name</span><input id="kn"></label><label class="f"><span>Ansprechpartner</span><input id="kp"></label><label class="f"><span>E-Mail</span><input id="ke"></label><label class="f"><span>PLZ Ort</span><input id="ko"></label><label class="f"><span>Land</span><input id="kl" value="DE"></label><label class="f"><span>USt-IdNr.</span><input id="ku"></label></div><button class="p" id="kadd">Kunde anlegen</button></div>' +
        '<div class="card" style="padding:0"><table><thead><tr><th>Nr.</th><th>Name</th><th>Ansprechpartner</th><th>E-Mail</th><th>Ort</th><th>Land</th><th class="r">Umsatz (EUR)</th><th></th></tr></thead><tbody>' +
        db.kunden.map(function (k) { var u = db.docs.filter(function (d) { return d.kunde === k.id && d.type === 'rechnungen' && (!d.waehrung || d.waehrung === 'EUR'); }).reduce(function (s, d) { return s + total(d).brutto; }, 0); return '<tr><td>' + esc(k.nr) + '</td><td>' + esc(k.name) + '</td><td>' + esc(k.person) + '</td><td>' + esc(k.email) + '</td><td>' + esc(k.ort) + '</td><td>' + esc(k.land) + '</td><td class="r">' + eur(u) + '</td><td><button type="button" data-customer-edit="'+k.id+'">Bearbeiten</button></td></tr>'; }).join('') + '</tbody></table></div>';
    },
    artikel: function () {
      return '<h1>Artikel</h1><div class="card"><div class="row"><label class="f"><span>Artikelnummer</span><input id="an"></label><label class="f"><span>Bezeichnung</span><input id="ab"></label><label class="f"><span>Preis netto</span><input id="ap" type="number" step="0.01"></label><label class="f"><span>USt %</span><select id="au">' + getRates().map(function(u){return '<option value="'+u+'">'+u+'</option>';}).join('') + '</select></label><label class="f"><span>Einheit</span><input id="ae" value="Stk"></label><label class="f"><span>Sachkonto</span><select id="a-ledger">' + ledgerOptions('') + '</select></label></div><button class="p" id="aadd">Artikel anlegen</button></div>' +
        '<div class="card" style="padding:0"><table><thead><tr><th>Nr.</th><th>Bezeichnung</th><th>Einheit</th><th class="r">USt</th><th class="r">Preis netto</th><th></th></tr></thead><tbody>' +
        db.artikel.map(function (a) { return '<tr><td>' + esc(a.nr) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.einheit) + '</td><td class="r">' + a.ust + ' %</td><td class="r">' + eur(a.preis) + '</td><td><button type="button" data-article-edit="'+a.id+'">Bearbeiten</button></td></tr>'; }).join('') + '</tbody></table></div>';
    },
    zahlungen: function () {
      return '<h1>Zahlungen</h1><div class="card" style="padding:0"><table><thead><tr><th>Datum</th><th>Beleg</th><th>Kunde</th><th>Art</th><th>Notiz</th><th class="r">Betrag</th></tr></thead><tbody>' +
        db.zahlungen.map(function (z) { var d = db.docs.filter(function (x) { return x.id === z.doc; })[0] || {}; return '<tr><td>' + dmy(z.datum) + '</td><td>' + esc(d.nr || '') + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(z.art) + '</td><td>' + esc(z.notiz) + '</td><td class="r">' + eur(z.betrag, d.waehrung) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    berichte: function () {
      var by = {}; db.docs.filter(function (d) { return d.type === 'rechnungen' || d.type === 'gutschriften' || d.type === 'stornos'; }).forEach(function (d) { var t = total(d); var cur=d.waehrung || 'EUR', key=d.shop+' · '+cur; var b = by[key] = by[key] || { n: 0, netto: 0, ust: 0, brutto: 0, currency: cur }; b.n++; b.netto += t.netto; b.ust += t.ustSum; b.brutto += t.brutto; });
      return '<h1>Berichte</h1><div class="card"><h2>Umsatz nach Shop (Rechnungen, Gutschriften, Stornos)</h2><table><thead><tr><th>Shop</th><th class="r">Belege</th><th class="r">Netto</th><th class="r">USt</th><th class="r">Brutto</th></tr></thead><tbody>' +
        Object.keys(by).map(function (s) { var b = by[s]; return '<tr><td>' + esc(s) + '</td><td class="r">' + b.n + '</td><td class="r">' + eur(b.netto, b.currency) + '</td><td class="r">' + eur(b.ust, b.currency) + '</td><td class="r">' + eur(b.brutto, b.currency) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="card"><h2>Exporte</h2><p class="mut">DATEV-Export, Belegliste CSV und USt-Voranmeldung folgen mit der API-Anbindung.</p><button id="csv">Belegliste als CSV (Testdaten)</button></div>';
    },
    einstellungen: function () {
      var e = db.einst;
      return '<h1>Einstellungen</h1><div class="card"><div class="row"><label class="f"><span>Firmenname</span><input id="ef" value="' + esc(e.firma) + '"></label><label class="f"><span>Zahlungsziel (Tage)</span><input id="ez" type="number" value="' + e.zahlungsziel + '"></label><label class="f"><span>Nummernkreis Rechnungen</span><input id="enk" value="' + esc(e.nummernkreis) + '"></label></div><label class="f" style="flex-direction:row;gap:6px"><input type="checkbox" id="ek"' + (e.kleinunternehmer ? ' checked' : '') + '> Kleinunternehmer (§ 19 UStG)</label><button class="p" id="esave">Speichern</button> <span id="msg" class="mut"></span></div>' +
        '<div class="card"><h2>Weitere Bereiche</h2><p class="mut">Briefpapier und Belegeinstellungen je Shop liegen im Menü unter „Belege“ bzw. „Briefpapier“. Bankdaten werden hier bewusst nicht gespeichert.</p><h2>easybill-API</h2><p class="mut">Noch nicht eingerichtet. Mit API-Schlüssel ersetzen echte Daten diese Testdaten.</p></div>';
    }
  };


  function leer(t, txt, cols) { return '<h1>' + t + '</h1><p class="mut">' + txt + '</p><div class="card" style="padding:0"><table><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table><p class="mut" style="padding:12px">Keine Testeinträge. Wird mit der API-Anbindung gefüllt.</p></div>'; }
  PAGES.alle = function () {
    var rows = db.docs.filter(function(d){return !d.archiviert;}).sort(function (a, b) { return b.datum < a.datum ? -1 : 1; });
    return '<h1>Alle Dokumente</h1><div class="card" style="padding:0"><table><thead><tr><th>Art</th><th>Nummer</th><th>Datum</th><th>Kunde</th><th>Shop</th><th>Status</th><th class="r">Brutto</th></tr></thead><tbody>' +
      rows.map(function (d) { return '<tr class="click" data-go="#' + d.type + '/' + d.id + '"><td>' + esc(TYPES[d.type].one) + '</td><td>' + esc(d.nr) + '</td><td>' + dmy(d.datum) + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(d.shop) + '</td><td>' + st(d.status) + '</td><td class="r">' + eur(total(d).brutto, d.waehrung) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };
  PAGES.benachrichtigungen = function () {
    var ue = db.docs.filter(function (d) { return d.status === 'ueberfaellig'; }), en = db.docs.filter(function (d) { return d.status === 'entwurf'; });
    return '<h1>Benachrichtigungen</h1><div class="card"><ul>' + ue.map(function (d) { return '<li>' + esc(TYPES[d.type].one + ' ' + d.nr) + ' ist überfällig.</li>'; }).join('') + en.map(function (d) { return '<li>' + esc(TYPES[d.type].one + ' ' + d.nr) + ' ist noch ein Entwurf.</li>'; }).join('') + '</ul></div>';
  };
  PAGES.hilfe = function(){return '<h1>Hilfe &amp; Support</h1><div class="card"><p>Das Rechnungssystem ist eine Testansicht. Eine Support-Anbindung ist noch nicht eingerichtet.</p></div>';};
  function getBuilderBackground(id){var config=(db.einst.briefpapierDaten||{})[id]||{};return config.backgrounds||{};}
  function saveBuilderBackground(id,backgrounds){
    var raw=localStorage.getItem(KEY);if(raw!==null && raw!==JSON.stringify(db))throw new Error('Die Testdaten wurden in einem anderen Tab geändert. Bitte Seite neu laden und erneut versuchen.');
    var previous=db.einst.briefpapierDaten, next=Object.assign({},previous||{}),config=Object.assign({},next[id]||{});config.backgrounds={first:backgrounds.first||'',next:backgrounds.next||''};next[id]=config;db.einst.briefpapierDaten=next;
    try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){db.einst.briefpapierDaten=previous;throw new Error('Die Bilder konnten nicht gespeichert werden. Bitte den verfügbaren Browser-Speicher prüfen.');}
    window.dispatchEvent(new Event('smk-stationery-background-changed'));
  }
  PAGES.briefpapier = function () {
    return '<h1>Dokumentenbuilder1 · Briefpapier</h1><p class="mut">Briefpapier gestalten und gespeicherte Profile bearbeiten. Hintergrundbilder werden dem unten gewählten Profil zugeordnet. <a href="../belege/briefpapier.php" target="_blank" rel="noopener">In eigenem Tab öffnen</a></p><section class="card" id="builder-background-controls" aria-label="Hintergrundbilder"><h2>Hintergrundbilder für das Briefpapier</h2><p>Im Builder ein Profil auswählen und unter „Hintergrund“ die Option „Briefpapierbild als Hintergrund“ einstellen. Die Bilder werden nur in diesem Browser gespeichert. Das Profil selbst wird separat im Builder gespeichert.</p><p id="builder-bg-profile" role="status">Profil wird geladen …</p><div class="invoice-data-grid"><label class="f"><span>Bild für Seite 1</span><input type="file" id="builder-bg-first" accept="image/png,image/jpeg" disabled></label><label class="f"><span>Bild für Folgeseiten (optional)</span><input type="file" id="builder-bg-next" accept="image/png,image/jpeg" disabled></label></div><p class="mut">PNG oder JPEG, je bis 500 KB. Ohne zweites Bild wird das erste Bild für alle Seiten verwendet. Die Bilder werden auf A4 gestreckt.</p><p id="builder-bg-first-status" class="mut"></p><p id="builder-bg-next-status" class="mut"></p><div class="bar"><button type="button" id="builder-bg-first-remove" disabled>Bild Seite 1 entfernen</button><button type="button" id="builder-bg-next-remove" disabled>Bild Folgeseiten entfernen</button><button type="button" class="p" id="builder-bg-save" disabled>Hintergrundbilder speichern</button></div><p id="builder-bg-message" role="status"></p></section><iframe class="stationery-frame" style="width:100%;height:calc(100vh - 210px);min-height:650px;border:1px solid #dce2e6;border-radius:8px;background:white" title="Dokumentenbuilder1 · Briefpapier" src="../belege/briefpapier.php"></iframe>';
  };
  PAGES.schriftverkehr = function () { return leer('Schriftverkehr', 'Briefe und freie Schreiben an Kontakte.', ['Datum', 'Kontakt', 'Betreff', 'Status']); };
  PAGES.archiv = function () {
    var rows=db.docs.filter(function(d){return d.archiviert===true;}).sort(function(a,b){return b.datum.localeCompare(a.datum);});
    return '<h1>Archiv</h1><p class="mut">Archivierte Testdokumente bleiben erhalten und können wieder geöffnet werden.</p><div class="card" style="padding:0"><table><thead><tr><th>Art</th><th>Nummer</th><th>Datum</th><th>Kunde</th><th>Status</th></tr></thead><tbody>'+rows.map(function(d){return '<tr class="click" data-go="#'+esc(d.type)+'/'+d.id+'"><td>'+esc(TYPES[d.type].one)+'</td><td>'+esc(d.nr)+'</td><td>'+dmy(d.datum)+'</td><td>'+esc(kunde(d.kunde).name)+'</td><td>'+st(d.status)+'</td></tr>';}).join('')+'</tbody></table>'+(rows.length?'':'<p class="mut" style="padding:12px">Keine archivierten Dokumente.</p>')+'</div>';
  };
  PAGES.postausgang = function () { return leer('Postausgang', 'Per E-Mail oder Post versendete Dokumente.', ['Datum', 'Dokument', 'Empfänger', 'Versandart', 'Status']); };
  PAGES.eingangsbelege = function () {
    var receipts=Array.isArray(db.eingangsbelege)?db.eingangsbelege:[];
    return '<h1>Belege</h1><div class="card"><p class="mut">Eingangsbelege als Testeinträge in diesem Browser erfassen; keine Buchung und kein Datei-Upload.</p><div class="row"><label class="f"><span>Datum</span><input id="receipt-date" type="date" value="'+TODAY+'"></label><label class="f"><span>Lieferant</span><input id="receipt-vendor" maxlength="150"></label><label class="f"><span>Belegnummer</span><input id="receipt-number" maxlength="80"></label><label class="f"><span>Kategorie</span><input id="receipt-category" maxlength="100"></label><label class="f"><span>Betrag (EUR)</span><input id="receipt-amount" type="number" step="0.01" min="0"></label></div><button class="p" id="receipt-add">Testbeleg hinzufügen</button><p class="mut" id="receipt-message" role="status"></p></div><div class="card" style="padding:0"><table><thead><tr><th>Datum</th><th>Lieferant</th><th>Belegnummer</th><th>Kategorie</th><th class="r">Betrag</th><th></th></tr></thead><tbody>'+receipts.map(function(r,i){return '<tr><td>'+esc(dmy(r.datum))+'</td><td>'+esc(r.lieferant)+'</td><td>'+esc(r.nummer)+'</td><td>'+esc(r.kategorie)+'</td><td class="r">'+eur(r.betrag)+'</td><td><button type="button" data-receipt-delete="'+i+'">Entfernen</button></td></tr>';}).join('')+'</tbody></table>'+(receipts.length?'':'<p class="mut" style="padding:12px">Noch keine Belege vorhanden.</p>')+'</div>';
  };
  PAGES.bank = function () { return leer('Bankkontenabgleich', 'Kontoumsätze mit offenen Rechnungen abgleichen. Bankdaten werden hier nicht gespeichert.', ['Datum', 'Verwendungszweck', 'Betrag', 'Zugeordnet']); };
  PAGES.sepa = function () { return leer('SEPA', 'Lastschriften und Überweisungsdateien.', ['Datum', 'Art', 'Anzahl', 'Summe', 'Status']); };

  function bind(page, arg) {
    root.querySelectorAll('[data-go]').forEach(function (r) { r.onclick = function () { location.hash = r.getAttribute('data-go'); }; });
    root.querySelectorAll('[data-new]').forEach(function (b) { b.onclick = function () { newDoc(b.getAttribute('data-new')); }; });
    var $ = function (id) { return document.getElementById(id); };
    if ($('q')) { var f = function () { var q = $('q').value.toLowerCase(), s = $('fs').value, sh = $('fshop').value; $('rows').querySelectorAll('tr').forEach(function (r) { r.style.display = (!q || r.dataset.q.indexOf(q) >= 0) && (!s || r.dataset.s === s) && (!sh || r.dataset.shop === sh) ? '' : 'none'; }); }; $('q').oninput = f; $('fs').onchange = f; $('fshop').onchange = f; }
    if ($('calc-save')) $('calc-save').onclick=function(){var mode=$('calc-default').value;if(['netto','brutto'].indexOf(mode)<0)return;db.einst.preisart=mode;save();$('calc-message').textContent='Berechnungsvorgabe in diesem Browser gespeichert.';};
    if ($('email-save')) $('email-save').onclick=function(){var subject=$('email-subject').value, body=$('email-body').value;if(subject.length>150||body.length>4000){$('email-message').textContent='Betreff oder Nachricht ist zu lang.';return;}db.einst.emailVorlage={betreff:subject,text:body};save();$('email-message').textContent='E-Mail-Vorlage in diesem Browser gespeichert.';};
    if ($('receipt-add')) $('receipt-add').onclick=function(){var date=$('receipt-date').value, vendor=$('receipt-vendor').value.trim(), number=$('receipt-number').value.trim(), category=$('receipt-category').value.trim(), raw=$('receipt-amount').value, amount=Number(raw);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!vendor||!number||raw===''||!Number.isFinite(amount)||amount<0||amount>100000000){$('receipt-message').textContent='Bitte Datum, Lieferant, Belegnummer und einen gültigen Betrag eingeben.';return;}if(!Array.isArray(db.eingangsbelege))db.eingangsbelege=[];db.eingangsbelege.push({datum:date,lieferant:vendor,nummer:number,kategorie:category,betrag:amount});save();render();$('receipt-message').textContent='Testbeleg in diesem Browser gespeichert.';};
    root.querySelectorAll('[data-receipt-delete]').forEach(function(b){b.onclick=function(){var i=+b.dataset.receiptDelete;if(!(db.eingangsbelege||[])[i]||!confirm('Diesen Testbeleg entfernen?'))return;db.eingangsbelege.splice(i,1);save();render();};});
    if ($('ledger-add')) $('ledger-add').onclick=function(){var code=$('ledger-code').value.trim(), name=$('ledger-name').value.trim();if(!/^[A-Za-z0-9._-]{1,30}$/.test(code)||!name){$('ledger-message').textContent='Bitte eine gültige Kontonummer und Bezeichnung eingeben.';return;}if(!Array.isArray(db.einst.sachkonten))db.einst.sachkonten=[];if(db.einst.sachkonten.some(function(x){return x.code.toLowerCase()===code.toLowerCase();})){$('ledger-message').textContent='Diese Kontonummer ist bereits vorhanden.';return;}db.einst.sachkonten.push({code:code,name:name});save();render();$('ledger-message').textContent='Sachkonto in diesem Browser gespeichert.';};
    root.querySelectorAll('[data-ledger-remove]').forEach(function(b){b.onclick=function(){var i=+b.dataset.ledgerRemove;if(!(db.einst.sachkonten||[])[i]||!confirm('Sachkonto aus der Auswahlliste entfernen? Bestehende Zuordnungen bleiben erhalten.'))return;db.einst.sachkonten.splice(i,1);save();render();};});
    if ($('retention-save')) $('retention-save').onclick=function(){var days=Number($('retention-days').value);try{EasySmartekSettingsCore.expiredArchiveIds([],days,Date.now());}catch(e){$('retention-message').textContent='Bitte eine ganze Zahl zwischen 1 und 3650 eingeben.';return;}db.einst.aufbewahrung={aktiv:$('retention-enabled').checked,tage:days};save();render();$('retention-message').textContent='Einstellung in diesem Browser gespeichert.';};
    if ($('tpl-add')) $('tpl-add').onclick=function(){var name=$('tpl-name').value.trim(), type=$('tpl-type').value, text=$('tpl-text').value.trim();if(!name||!text||!TYPES[type]){$('tpl-message').textContent='Bitte Name, Dokumentart und Standardtext ausfüllen.';return;}if(!Array.isArray(db.einst.vorlagen))db.einst.vorlagen=[];db.einst.vorlagen.push({name:name,type:type,text:text});save();render();$('tpl-message').textContent='Vorlage in diesem Browser gespeichert.';};
    root.querySelectorAll('[data-tpl-remove]').forEach(function(b){b.onclick=function(){var i=+b.dataset.tplRemove;if(!(db.einst.vorlagen||[])[i]||!confirm('Vorlage entfernen?'))return;db.einst.vorlagen.splice(i,1);save();render();};});
    if ($('currency-save')) $('currency-save').onclick=function(){var c=$('currency-default').value;if(['EUR','USD','GBP','CHF'].indexOf(c)<0)return;db.einst.waehrung=c;save();$('currency-message').textContent='Standardwährung in diesem Browser gespeichert.';};
    if ($('tax-save')) $('tax-save').onclick=function(){try { db.einst.steuersaetze=EasySmartekSettingsCore.parseRates($('tax-rates').value);save();render();$('tax-message').textContent='Steuersätze in diesem Browser gespeichert.'; } catch(e){$('tax-message').textContent=e.message;} };
    if ($('tb-add')) $('tb-add').onclick=function(){ var name=$('tb-name').value.trim(), text=$('tb-text').value.trim(); if(!name||!text){$('tb-message').textContent='Bitte Bezeichnung und Text ausfüllen.';return;} if(!Array.isArray(db.einst.textbausteine))db.einst.textbausteine=[]; db.einst.textbausteine.push({name:name,text:text});save();render();$('tb-message').textContent='Textbaustein in diesem Browser gespeichert.'; };
    root.querySelectorAll('[data-block-remove]').forEach(function(b){b.onclick=function(){var i=+b.dataset.blockRemove; if(!Array.isArray(db.einst.textbausteine)||!db.einst.textbausteine[i])return; if(!confirm('Textbaustein entfernen?'))return; db.einst.textbausteine.splice(i,1);save();render();};});
    if ($('num-save')) $('num-save').onclick=function(){
      var pattern=$('num-pattern').value.trim(), next=Number($('num-next').value);
      try { EasySmartekSettingsCore.nextNumber(pattern,TODAY.slice(0,4),next,db.docs.map(function(d){return d.nr;})); }
      catch(e) { $('num-message').textContent=e.message; return; }
      db.einst.nummernkreis=pattern; db.einst.naechsteRechnungsnummer=next; save(); render(); $('num-message').textContent='Nummernkreis in diesem Browser gespeichert.';
    };
    if ($('reset')) $('reset').onclick = function () { if (confirm(tr('Testdaten zurücksetzen?'))) { db = seed(); save(); render(); } };
    if (TYPES[page] && arg) {
      var d = db.docs.filter(function (x) { return x.id === +arg; })[0]; if (!d) return;
      var read = function () { var invalid=false;root.querySelectorAll('tr.pos').forEach(function(r){var q=r.querySelector('[data-k="menge"]'), p=r.querySelector('[data-k="preis"]');if(!q||!p||q.value===''||p.value===''||!Number.isFinite(+q.value)||!Number.isFinite(+p.value)||+q.value<0||+p.value<0||(+q.value)*(+p.value)>1e10)invalid=true;});if(invalid){alert('Bitte gültige, nicht negative Mengen und Preise eingeben.');throw new Error('Ungültige Position');} d.kunde = +$('dk').value; d.shop = $('dshop').value; d.nr = $('dnr').value; d.datum = $('ddat').value; d.faellig = $('dfae').value; d.status = $('dst').value; d.waehrung = $('dcurrency').value; d.text = $('dtext').value;
        root.querySelectorAll('tr.pos').forEach(function (r) { var p = d.pos[+r.dataset.i]; r.querySelectorAll('[data-k]').forEach(function (i) { var k = i.dataset.k; p[k] = k === 'text' || k === 'einheit' || k === 'konto' ? i.value : +i.value; }); }); };
      root.querySelectorAll('.card input, .card select, .card textarea').forEach(function (i) { if (i.id !== 'addart' && i.id !== 'dcurrency' && i.id !== 'd-price-mode' && i.id !== 'profile-select' && !i.hasAttribute('data-stationery-value') && !i.hasAttribute('data-stationery-column') && i.id !== 'bg-first' && i.id !== 'bg-next') i.onchange = function () { read(); save(); render(); }; });
      if ($('d-price-mode')) $('d-price-mode').onchange=function(){var before=d.preisart||'netto';if(this.value!==before && d.pos.length && !confirm('Preisart ändern? Die eingegebenen Zahlen werden nicht umgerechnet.')){this.value=before;return;}read();d.preisart=this.value;save();render();};
      $('dcurrency').onchange=function(){var before=d.waehrung||'EUR';if(this.value!==before && (d.pos.length || db.zahlungen.some(function(z){return z.doc===d.id;})) && !confirm('Währung ändern? Bestehende Zahlen werden nicht umgerechnet.')) {this.value=before;return;} read();save();render();};
      $('addart').onchange = function () { var a = db.artikel.filter(function (x) { return x.id === +$('addart').value; })[0]; if (a) { read(); d.pos.push({ text: a.name, menge: 1, einheit: a.einheit, preis: a.preis, ust: a.ust, konto: a.konto || '' }); save(); render(); } };
      $('addfree').onclick = function () { read(); d.pos.push({ text: '', menge: 1, einheit: 'Stk', preis: 0, ust: getRates()[0] }); save(); render(); };
      root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { read(); d.pos.splice(+b.dataset.del, 1); save(); render(); }; });
      $('dsave').onclick = function () { read(); save(); render(); document.getElementById('msg').textContent = tr('Gespeichert (nur in diesem Browser).'); };
      var initialBg=((db.einst.briefpapierDaten||{})[d.profilId]||{}).backgrounds||{}, pendingBg={first:initialBg.first||'',next:initialBg.next||''}, bgSelection={first:0,next:0}, bgBusy={first:false,next:false};
      ['first','next'].forEach(function(slot){var field=$('bg-'+slot),remove=$('bg-'+slot+'-remove');if(field)field.onchange=function(){var file=this.files&&this.files[0],status=$('bg-'+slot+'-status');if(!file)return;var seq=++bgSelection[slot],profileId=d.profilId;if(['image/png','image/jpeg'].indexOf(file.type)<0||file.size<1||file.size>500*1024){status.textContent='Bitte PNG oder JPEG mit höchstens 500 KB wählen.';this.value='';return;}status.textContent='Bild wird geprüft …';bgBusy[slot]=true;var reader=new FileReader();reader.onerror=function(){if(seq===bgSelection[slot]){bgBusy[slot]=false;if(status)status.textContent='Bild konnte nicht gelesen werden.';}};reader.onload=function(){if(seq!==bgSelection[slot]||profileId!==d.profilId)return;var url=String(reader.result||'');if(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(url)){bgBusy[slot]=false;status.textContent='Ungültiges Bildformat.';return;}var image=new Image();image.onerror=function(){if(seq===bgSelection[slot]){bgBusy[slot]=false;status.textContent='Die Datei ist kein lesbares PNG- oder JPEG-Bild.';}};image.onload=function(){if(seq!==bgSelection[slot]||profileId!==d.profilId)return;bgBusy[slot]=false;if(image.naturalWidth<1||image.naturalHeight<1||image.naturalWidth>6000||image.naturalHeight>6000||image.naturalWidth*image.naturalHeight>24000000){status.textContent='Das Bild ist zu groß (maximal 6000 Pixel je Seite und 24 Megapixel).';return;}pendingBg[slot]=url;status.textContent='Bild ausgewählt. Bitte Briefpapierdaten speichern.';};image.src=url;};reader.readAsDataURL(file);};if(remove)remove.onclick=function(){bgSelection[slot]++;bgBusy[slot]=false;pendingBg[slot]='';$('bg-'+slot+'-status').textContent='Zum Entfernen bitte Briefpapierdaten speichern.';};});
      if($('stationery-data-save')) $('stationery-data-save').onclick=function(){if(bgBusy.first||bgBusy.next){alert('Bitte warten, bis die Bildprüfung abgeschlossen ist.');return;}var values={},columns=[];root.querySelectorAll('[data-stationery-value]').forEach(function(x){values[x.dataset.stationeryValue]=x.value;});root.querySelectorAll('[data-stationery-column]').forEach(function(x){columns[+x.dataset.stationeryColumn]=x.value;});read();db.einst.briefpapierDaten=db.einst.briefpapierDaten||{};var previous=db.einst.briefpapierDaten[d.profilId];db.einst.briefpapierDaten[d.profilId]={values:values,columns:columns,backgrounds:pendingBg};try{save();}catch(e){if(previous)db.einst.briefpapierDaten[d.profilId]=previous;else delete db.einst.briefpapierDaten[d.profilId];return;}render();};
      $('dprint').onclick = function () {
        if(d.profilId && !profileState.profiles.some(function(p){return p.id===d.profilId;})){alert('Bitte zuerst die gespeicherten Briefpapierprofile laden.');return;}
        var sheets=$('invoice-pages'); if(d.profilId && (!sheets || sheets.dataset.ready!=='true')){alert('Bitte zuerst ein gültiges Briefpapierprofil laden und die Vorschau prüfen.');return;}
        var w = window.open('', '_blank'); if (!w) { alert('Bitte Pop-ups zum Drucken erlauben.'); return; }
        w.document.write('<html><head><title>' + esc(d.nr) + '</title><style>body{background:#fff}.paper{border:0;box-shadow:none;width:210mm;font-size:11pt;container-type:inline-size;overflow:hidden}.stationery-layer{position:absolute;inset:0;pointer-events:none;z-index:0}.stationery-shape,.stationery-text{position:absolute;display:block}.stationery-layer img{object-fit:fill}.paper>:not(.stationery-layer):not(.ft){position:relative;z-index:1}.paper>.ft{z-index:1}</style></head><body>' + (d.profilId?sheets.outerHTML:root.querySelector('.paper').outerHTML) + '</body></html>');
        var ready=['rechnungen.css','letterhead.css?v=20261128-2'].map(function(url){return new Promise(function(resolve,reject){var css=w.document.createElement('link');css.rel='stylesheet';css.onload=resolve;css.onerror=reject;css.href=url;w.document.head.appendChild(css);});});
        Array.prototype.forEach.call(w.document.images,function(img){ready.push(new Promise(function(resolve,reject){if(img.complete){if(img.naturalWidth)resolve();else reject();}else{img.onload=resolve;img.onerror=reject;}}));});w.document.close();
        Promise.race([Promise.all(ready),new Promise(function(_,reject){setTimeout(reject,10000);})]).then(function(){return w.document.fonts?w.document.fonts.ready:null;}).then(function(){w.focus();w.print();}).catch(function(){alert('Druckvorlage oder Briefpapierbild konnte nicht geladen werden. Bitte Druckvorschau schließen und erneut versuchen.');});
      };
      function loadProfiles() {
        if(profileState.loading)return;
        profileState.loading=true;
        var button=$('profiles-load'),message=$('profiles-message');if(button)button.disabled=true;if(message)message.textContent='Vorlagen werden geladen …';
        fetch('../belege/api.php?bereich=briefpapier',{credentials:'same-origin',cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('Profile konnten nicht geladen werden.');return r.json();}).then(function(data){
          var saved=Array.isArray(data.profiles)?data.profiles.filter(function(p){return p && typeof p.id==='string' && typeof p.name==='string' && p.profile && p.profile.schema==='stationery-profile-v2';}):[];
          var defaults=(window.EasySmartekPresets||[]).filter(function(p){return p && p.profile && p.profile.schema==='stationery-profile-v2' && !saved.some(function(x){return x.id===p.key;});}).map(function(p){return {id:p.key,name:p.label,profile:p.profile,assets:p.assets||{}};});
          profileState.profiles=saved.concat(defaults);profileState.loaded=true;profileState.loading=false;
          var parts=(location.hash||'').slice(1).split('/'), current=db.docs.filter(function(x){return x.id===+parts[1];})[0],select=$('profile-select');
          if(TYPES[parts[0]] && current && select){var currentValue=select.value||current.profilId||'',options='<option value="">Kein Profil</option>';if(currentValue&&!profileState.profiles.some(function(p){return p.id===currentValue;}))options+='<option value="'+esc(currentValue)+'">Gespeichertes Profil nicht gefunden</option>';options+=profileState.profiles.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>';}).join('');select.innerHTML=options;select.value=currentValue;if($('profiles-message'))$('profiles-message').textContent=profileState.profiles.length?'Vorlagen geladen.':'Keine Vorlagen vorhanden.';if($('profiles-load'))$('profiles-load').disabled=false;if(current.profilId && typeof EasySmartekPaginate==='function')renderProfileSheets(parts[0],parts[1]);}
        }).catch(function(){profileState.loading=false;profileState.loaded=false;if($('profiles-message'))$('profiles-message').textContent='Vorlagen konnten nicht geladen werden. Anmeldung und Verbindung prüfen.';if($('profiles-load'))$('profiles-load').disabled=false;});
      }
      if ($('profiles-load')) $('profiles-load').onclick=loadProfiles;
      if (!profileState.loaded && !profileState.loading) loadProfiles();
      if ($('profile-select')) $('profile-select').onchange=function(){read();d.profilId=this.value;save();render();};
      if ($('attach-file')) $('attach-file').onchange=function(){
        var file=this.files && this.files[0]; if(!file)return;
        var message=$('attach-message'), accepted=['application/pdf','image/png','image/jpeg'];
        if(accepted.indexOf(file.type)<0 || file.size>500*1024 || file.size===0) { message.textContent='Bitte eine PDF-, PNG- oder JPEG-Datei mit höchstens 500 KB wählen.'; this.value=''; return; }
        if((d.anhaenge||[]).length>=3){message.textContent='Höchstens drei Anhänge pro Testdokument.';this.value='';return;}
        var reader=new FileReader();reader.onerror=function(){message.textContent='Datei konnte nicht gelesen werden.';};reader.onload=function(){
          var item={name:file.name.slice(0,200),type:file.type,data:String(reader.result)}; if(!Array.isArray(d.anhaenge))d.anhaenge=[];d.anhaenge.push(item);
          try {read();save();render();} catch(e){d.anhaenge.pop();message.textContent='Anhang konnte nicht gespeichert werden.';}
        };reader.readAsDataURL(file);
      };
      root.querySelectorAll('[data-attach-remove]').forEach(function(b){b.onclick=function(){var i=+b.dataset.attachRemove;if(!(d.anhaenge||[])[i]||!confirm('Anhang aus diesem Testdokument entfernen?'))return;read();d.anhaenge.splice(i,1);save();render();};});
      root.querySelectorAll('[data-attach-download]').forEach(function(b){b.onclick=function(){var x=(d.anhaenge||[])[+b.dataset.attachDownload];if(!x||!/^data:(application\/pdf|image\/png|image\/jpeg);base64,/.test(x.data))return;var a=document.createElement('a');a.href=x.data;a.download=x.name;a.click();};});
      if ($('tpl-apply')) $('tpl-apply').onclick=function(){var x=(db.einst.vorlagen||[])[+$('tpl-select').value];if(!x||x.type!==page)return;if($('dtext').value&&!confirm('Vorhandenen Dokumenttext durch den Standardtext ersetzen?'))return;$('dtext').value=x.text;read();save();render();};
      if ($('tb-insert')) $('tb-insert').onclick=function(){var b=(db.einst.textbausteine||[])[+$('tb-select').value];if(!b)return; $('dtext').value += ($('dtext').value?'\n':'')+b.text;read();save();render();};
      $('dcopy').onclick = function () { read(); newDoc(page, d); };
      $('darchive').onclick = function () { read(); d.archiviert = !d.archiviert; d.archiviertAm = d.archiviert ? Date.now() : null; save(); render(); };
      $('ddel').onclick = function () { if (confirm(tr('Testbeleg löschen?'))) { db.docs = db.docs.filter(function (x) { return x !== d; }); save(); location.hash = '#' + page; } };
      root.querySelectorAll('[data-conv]').forEach(function (b) { b.onclick = function () { read(); save(); newDoc(b.dataset.conv, d); }; });
      if ($('dpay')) $('dpay').onclick = function () { read(); db.zahlungen.push({ id: ++db.nextId, doc: d.id, datum: TODAY, betrag: total(d).brutto, art: 'Überweisung', notiz: 'Testzahlung' }); d.status = 'bezahlt'; save(); render(); };
    }
    if ($('kadd')) $('kadd').onclick = function () { if (!$('kn').value.trim()) return; var id=+$('kadd').dataset.editId, k=db.kunden.filter(function(x){return x.id===id;})[0];if(!k){k={id:++db.nextId,nr:'K-'+(1000+db.kunden.length+1)};db.kunden.push(k);} k.name=$('kn').value;k.person=$('kp').value;k.email=$('ke').value;k.ort=$('ko').value;k.land=$('kl').value;k.ustid=$('ku').value;save();render(); };
    root.querySelectorAll('[data-customer-edit]').forEach(function(b){b.onclick=function(){var k=db.kunden.filter(function(x){return x.id===+b.dataset.customerEdit;})[0];if(!k)return;$('kn').value=k.name||'';$('kp').value=k.person||'';$('ke').value=k.email||'';$('ko').value=k.ort||'';$('kl').value=k.land||'';$('ku').value=k.ustid||'';$('kadd').dataset.editId=k.id;$('kadd').textContent='Änderungen speichern';$('kn').focus();};});
    if ($('aadd')) $('aadd').onclick = function () { if (!$('ab').value.trim()) return;var id=+$('aadd').dataset.editId,a=db.artikel.filter(function(x){return x.id===id;})[0];if(!a){a={id:++db.nextId};db.artikel.push(a);}a.nr=$('an').value;a.name=$('ab').value;a.preis=+$('ap').value||0;a.ust=+$('au').value;a.einheit=$('ae').value;a.konto=$('a-ledger').value;save();render(); };
    root.querySelectorAll('[data-article-edit]').forEach(function(b){b.onclick=function(){var a=db.artikel.filter(function(x){return x.id===+b.dataset.articleEdit;})[0];if(!a)return;$('an').value=a.nr||'';$('ab').value=a.name||'';$('ap').value=a.preis;if(!getRates().some(function(x){return x===+a.ust;})){var opt=document.createElement('option');opt.value=String(a.ust);opt.textContent=String(a.ust)+' (bisher)';$('au').appendChild(opt);}$('au').value=String(a.ust);$('ae').value=a.einheit||'';if(a.konto && !(db.einst.sachkonten||[]).some(function(x){return x.code===a.konto;})){var ko=document.createElement('option');ko.value=a.konto;ko.textContent=a.konto+' (bisher)';$('a-ledger').appendChild(ko);}$('a-ledger').value=a.konto||'';$('aadd').dataset.editId=a.id;$('aadd').textContent='Änderungen speichern';$('ab').focus();};});
    if ($('esave')) $('esave').onclick = function () { try { EasySmartekSettingsCore.nextNumber($('enk').value.trim(),TODAY.slice(0,4),1,[]); } catch(e) { $('msg').textContent=e.message; return; } db.einst.firma = $('ef').value; db.einst.zahlungsziel = +$('ez').value || 14; db.einst.nummernkreis = $('enk').value; db.einst.kleinunternehmer = $('ek').checked; save(); $('msg').textContent = tr('Gespeichert (nur in diesem Browser).'); };
    if ($('csv')) $('csv').onclick = function () { var l = [['Typ', 'Nummer', 'Datum', 'Kunde', 'Shop', 'Status', 'Netto', 'USt', 'Brutto']].concat(db.docs.map(function (d) { var t = total(d); return [TYPES[d.type].one, d.nr, d.datum, kunde(d.kunde).name, d.shop, STL[d.status], t.netto.toFixed(2), t.ustSum.toFixed(2), t.brutto.toFixed(2)]; })); var b = new Blob(['﻿' + l.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n')], { type: 'text/csv' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'belegliste-testdaten.csv'; a.click(); };
  }
  window.addEventListener('hashchange', function(){profileState.loaded=false;render();});
  render();
  runRetention();
  window.setInterval(runRetention, 3600000);
})();
