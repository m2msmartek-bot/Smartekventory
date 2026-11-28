/* Rechnungen (Testansicht) – eigener Aufbau, nur Testdaten. Keine Verbindung zu easybill.
   Später: Datenquelle durch easybill-REST-API ersetzen (siehe README). */
(function () {
  'use strict';
  var KEY = 'smk-rechnungen-test-v1';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var eur = function (n) { return (Math.round(n * 100) / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }); };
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
  function load() { try { var s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {} return seed(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function total(d) {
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
    ['System', [['einstellungen', 'Einstellungen']]]
  ];
  var root = document.getElementById('app');

  function render() {
    var h = (location.hash || '#dashboard').slice(1).split('/');
    var page = h[0], arg = h[1];
    var nav = NAV.map(function (g) { return '<div class="h">' + g[0] + '</div>' + g[1].map(function (i) { return '<a href="#' + i[0] + '" class="' + (i[0] === page ? 'on' : '') + '">' + i[1] + '</a>'; }).join(''); }).join('');
    var body;
    if (TYPES[page]) body = arg ? docView(page, arg) : docList(page);
    else body = (PAGES[page] || PAGES.dashboard)(arg);
    root.innerHTML = '<div class="shell"><nav class="side">' + nav + '</nav><main><div class="test">Testansicht mit erfundenen Daten. Noch keine Verbindung zu easybill; Änderungen bleiben nur in diesem Browser.</div>' + body + '</main></div>';
    bind(page, arg);
  }

  function docList(type) {
    var T = TYPES[type];
    var rows = db.docs.filter(function (d) { return d.type === type; }).sort(function (a, b) { return b.datum < a.datum ? -1 : 1; });
    return '<h1>' + T.label + '</h1><div class="bar"><button class="p" data-new="' + type + '">+ ' + T.one + ' erstellen</button>' +
      '<input id="q" placeholder="Suche Nummer oder Kunde"><select id="fs"><option value="">Alle Status</option>' + T.st.map(function (s) { return '<option value="' + s + '">' + STL[s] + '</option>'; }).join('') + '</select>' +
      '<select id="fshop"><option value="">Alle Shops</option>' + SHOPS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="card" style="padding:0"><table><thead><tr><th>Nummer</th><th>Datum</th><th>Kunde</th><th>Shop</th><th>Status</th><th class="r">Netto</th><th class="r">Brutto</th></tr></thead><tbody id="rows">' +
      rows.map(function (d) { var t = total(d); return '<tr class="click" data-go="#' + type + '/' + d.id + '" data-s="' + d.status + '" data-shop="' + esc(d.shop) + '" data-q="' + esc((d.nr + ' ' + kunde(d.kunde).name).toLowerCase()) + '"><td>' + esc(d.nr) + '</td><td>' + dmy(d.datum) + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(d.shop) + '</td><td>' + st(d.status) + '</td><td class="r">' + eur(t.netto) + '</td><td class="r">' + eur(t.brutto) + '</td></tr>'; }).join('') +
      '</tbody></table>' + (rows.length ? '' : '<p class="mut" style="padding:12px">Noch keine Einträge.</p>') + '</div>';
  }

  function docView(type, id) {
    var d = db.docs.filter(function (x) { return x.id === +id; })[0];
    if (!d) return '<p>Nicht gefunden.</p>';
    var T = TYPES[type], t = total(d), k = kunde(d.kunde);
    var pos = d.pos.map(function (p, i) { return '<tr class="pos" data-i="' + i + '"><td><input data-k="text" value="' + esc(p.text) + '"></td><td style="width:70px"><input data-k="menge" type="number" step="any" value="' + p.menge + '"></td><td style="width:60px"><input data-k="einheit" value="' + esc(p.einheit) + '"></td><td style="width:95px"><input data-k="preis" type="number" step="0.01" value="' + p.preis + '"></td><td style="width:70px"><select data-k="ust">' + [19, 7, 0].map(function (u) { return '<option' + (+p.ust === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></td><td class="r">' + eur(p.menge * p.preis) + '</td><td><button class="l" data-del="' + i + '">✕</button></td></tr>'; }).join('');
    var ustRows = Object.keys(t.ust).map(function (u) { return '<tr><td>zzgl. ' + u + ' % USt.</td><td class="r">' + eur(t.ust[u]) + '</td></tr>'; }).join('');
    var form = '<div class="card"><div class="row"><label class="f"><span>Kunde</span><select id="dk">' + db.kunden.map(function (c) { return '<option value="' + c.id + '"' + (c.id === +d.kunde ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>Shop / Briefpapier</span><select id="dshop">' + SHOPS.map(function (s) { return '<option' + (s === d.shop ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row"><label class="f"><span>Nummer</span><input id="dnr" value="' + esc(d.nr) + '"></label><label class="f"><span>Datum</span><input id="ddat" type="date" value="' + d.datum + '"></label><label class="f"><span>Fällig am</span><input id="dfae" type="date" value="' + d.faellig + '"></label>' +
      '<label class="f"><span>Status</span><select id="dst">' + T.st.map(function (s) { return '<option value="' + s + '"' + (s === d.status ? ' selected' : '') + '>' + STL[s] + '</option>'; }).join('') + '</select></label></div></div>' +
      '<div class="card"><h2>Positionen</h2><table><thead><tr><th>Bezeichnung</th><th>Menge</th><th>Einheit</th><th>Einzelpreis</th><th>USt %</th><th class="r">Gesamt</th><th></th></tr></thead><tbody>' + pos + '</tbody></table>' +
      '<div class="bar" style="margin-top:8px"><select id="addart"><option value="">Artikel hinzufügen …</option>' + db.artikel.map(function (a) { return '<option value="' + a.id + '">' + esc(a.nr + ' · ' + a.name) + '</option>'; }).join('') + '</select><button id="addfree">Freie Position</button></div>' +
      '<table class="sum" style="max-width:320px;margin-left:auto"><tr><td>Netto</td><td class="r">' + eur(t.netto) + '</td></tr>' + ustRows + '<tr class="t"><td>Gesamt</td><td class="r">' + eur(t.brutto) + '</td></tr></table></div>' +
      '<div class="card"><label class="f"><span>Text unter den Positionen</span><textarea id="dtext" rows="3">' + esc(d.text) + '</textarea></label></div>';
    var paper = '<div class="paper"><div style="text-align:right;font-weight:700;font-size:11px">' + esc(d.shop) + '</div><div class="snd" style="margin-top:28px">' + esc(db.einst.firma) + '</div><div>' + esc(k.name) + '<br>' + esc(k.person || '') + '<br>' + esc(k.ort || '') + '</div>' +
      '<h3>' + esc(T.one) + ' ' + esc(d.nr) + '</h3><div style="text-align:right">Datum: ' + dmy(d.datum) + '</div><table><thead><tr><th>Pos.</th><th>Bezeichnung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Gesamt</th></tr></thead><tbody>' +
      d.pos.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(p.text) + '</td><td class="r">' + p.menge + ' ' + esc(p.einheit) + '</td><td class="r">' + eur(p.preis) + '</td><td class="r">' + eur(p.menge * p.preis) + '</td></tr>'; }).join('') +
      '</tbody></table><table class="sum" style="width:55%;margin-left:auto"><tr><td>Netto</td><td class="r">' + eur(t.netto) + '</td></tr>' + ustRows + '<tr class="t"><td>Gesamt</td><td class="r">' + eur(t.brutto) + '</td></tr></table>' +
      (type === 'rechnungen' ? '<p>Zahlbar bis ' + dmy(d.faellig) + '.</p>' : '') + '<p>' + esc(d.text) + '</p><div class="ft">Testdokument – Fußzeile kommt später aus dem Briefpapier-Profil des Shops.</div></div>';
    var actions = '<button class="p" id="dsave">Speichern</button><button id="dprint">Drucken / PDF</button>' +
      (type === 'angebote' ? '<button data-conv="auftraege">In Auftragsbestätigung umwandeln</button><button data-conv="rechnungen">In Rechnung umwandeln</button>' : '') +
      (type === 'auftraege' ? '<button data-conv="lieferscheine">Lieferschein erstellen</button><button data-conv="rechnungen">Rechnung erstellen</button>' : '') +
      (type === 'rechnungen' ? '<button id="dpay">Zahlung erfassen</button><button data-conv="mahnungen">Mahnung erstellen</button><button data-conv="gutschriften">Gutschrift erstellen</button><button data-conv="stornos">Stornieren</button>' : '') +
      '<button id="dcopy">Kopieren</button><button id="ddel">Löschen</button>';
    return '<div class="bar"><a href="#' + type + '">← ' + T.label + '</a></div><h1>' + esc(T.one) + ' ' + esc(d.nr) + ' ' + st(d.status) + '</h1><div class="bar">' + actions + '<span id="msg" class="mut"></span></div><div class="grid2"><div>' + form + '</div><div>' + paper + '</div></div>';
  }

  function newDoc(type, from) {
    var cnt = db.docs.filter(function (d) { return d.type === type; }).length + 1;
    var d = { id: ++db.nextId, type: type, nr: TYPES[type].pre + '-' + TODAY.slice(0, 4) + '-' + String(cnt).padStart(4, '0'), kunde: from ? from.kunde : db.kunden[0].id, shop: from ? from.shop : SHOPS[0], datum: TODAY, faellig: addDays(TODAY, db.einst.zahlungsziel), status: 'entwurf', text: from ? 'Bezug: ' + from.nr : '', pos: from ? JSON.parse(JSON.stringify(from.pos)) : [] };
    db.docs.push(d); save(); location.hash = '#' + type + '/' + d.id;
  }

  var PAGES = {
    dashboard: function () {
      var re = db.docs.filter(function (d) { return d.type === 'rechnungen'; });
      var sum = function (f) { return re.filter(f).reduce(function (s, d) { return s + total(d).brutto; }, 0); };
      var month = TODAY.slice(0, 7);
      return '<h1>Dashboard</h1><div class="kpis"><div class="kpi"><span>Offene Rechnungen</span><b>' + eur(sum(function (d) { return d.status === 'offen'; })) + '</b></div>' +
        '<div class="kpi"><span>Überfällig</span><b style="color:var(--bad)">' + eur(sum(function (d) { return d.status === 'ueberfaellig'; })) + '</b></div>' +
        '<div class="kpi"><span>Umsatz diesen Monat (brutto)</span><b>' + eur(sum(function (d) { return d.datum.slice(0, 7) === month && d.status !== 'entwurf'; })) + '</b></div>' +
        '<div class="kpi"><span>Entwürfe</span><b>' + re.filter(function (d) { return d.status === 'entwurf'; }).length + '</b></div></div>' +
        '<div class="card"><h2>Zuletzt bearbeitet</h2><table><tbody>' + db.docs.slice().sort(function (a, b) { return b.datum < a.datum ? -1 : 1; }).slice(0, 8).map(function (d) { return '<tr class="click" data-go="#' + d.type + '/' + d.id + '"><td>' + esc(TYPES[d.type].one) + '</td><td>' + esc(d.nr) + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + dmy(d.datum) + '</td><td>' + st(d.status) + '</td><td class="r">' + eur(total(d).brutto) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="bar"><button class="p" data-new="rechnungen">+ Rechnung</button><button data-new="angebote">+ Angebot</button><button id="reset">Testdaten zurücksetzen</button></div>';
    },
    wiederkehrend: function () {
      return '<h1>Wiederkehrende Dokumente</h1><p class="mut">Vorlagen, aus denen automatisch Rechnungen entstehen (in der Testansicht ohne Automatik).</p><div class="card" style="padding:0"><table><thead><tr><th>Kunde</th><th>Shop</th><th>Text</th><th>Intervall</th><th>Nächste</th><th class="r">Betrag netto</th></tr></thead><tbody>' +
        db.wiederkehrend.map(function (w) { return '<tr><td>' + esc(kunde(w.kunde).name) + '</td><td>' + esc(w.shop) + '</td><td>' + esc(w.text) + '</td><td>' + esc(w.intervall) + '</td><td>' + dmy(w.naechste) + '</td><td class="r">' + eur(w.betrag) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    kunden: function () {
      return '<h1>Kunden</h1><div class="card"><div class="row"><label class="f"><span>Firma / Name</span><input id="kn"></label><label class="f"><span>Ansprechpartner</span><input id="kp"></label><label class="f"><span>E-Mail</span><input id="ke"></label><label class="f"><span>PLZ Ort</span><input id="ko"></label><label class="f"><span>Land</span><input id="kl" value="DE"></label><label class="f"><span>USt-IdNr.</span><input id="ku"></label></div><button class="p" id="kadd">Kunde anlegen</button></div>' +
        '<div class="card" style="padding:0"><table><thead><tr><th>Nr.</th><th>Name</th><th>Ansprechpartner</th><th>E-Mail</th><th>Ort</th><th>Land</th><th class="r">Umsatz</th></tr></thead><tbody>' +
        db.kunden.map(function (k) { var u = db.docs.filter(function (d) { return d.kunde === k.id && d.type === 'rechnungen'; }).reduce(function (s, d) { return s + total(d).brutto; }, 0); return '<tr><td>' + esc(k.nr) + '</td><td>' + esc(k.name) + '</td><td>' + esc(k.person) + '</td><td>' + esc(k.email) + '</td><td>' + esc(k.ort) + '</td><td>' + esc(k.land) + '</td><td class="r">' + eur(u) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    artikel: function () {
      return '<h1>Artikel</h1><div class="card"><div class="row"><label class="f"><span>Artikelnummer</span><input id="an"></label><label class="f"><span>Bezeichnung</span><input id="ab"></label><label class="f"><span>Preis netto</span><input id="ap" type="number" step="0.01"></label><label class="f"><span>USt %</span><select id="au"><option>19</option><option>7</option><option>0</option></select></label><label class="f"><span>Einheit</span><input id="ae" value="Stk"></label></div><button class="p" id="aadd">Artikel anlegen</button></div>' +
        '<div class="card" style="padding:0"><table><thead><tr><th>Nr.</th><th>Bezeichnung</th><th>Einheit</th><th class="r">USt</th><th class="r">Preis netto</th></tr></thead><tbody>' +
        db.artikel.map(function (a) { return '<tr><td>' + esc(a.nr) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.einheit) + '</td><td class="r">' + a.ust + ' %</td><td class="r">' + eur(a.preis) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    zahlungen: function () {
      return '<h1>Zahlungen</h1><div class="card" style="padding:0"><table><thead><tr><th>Datum</th><th>Beleg</th><th>Kunde</th><th>Art</th><th>Notiz</th><th class="r">Betrag</th></tr></thead><tbody>' +
        db.zahlungen.map(function (z) { var d = db.docs.filter(function (x) { return x.id === z.doc; })[0] || {}; return '<tr><td>' + dmy(z.datum) + '</td><td>' + esc(d.nr || '') + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(z.art) + '</td><td>' + esc(z.notiz) + '</td><td class="r">' + eur(z.betrag) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    },
    berichte: function () {
      var by = {}; db.docs.filter(function (d) { return d.type === 'rechnungen' || d.type === 'gutschriften' || d.type === 'stornos'; }).forEach(function (d) { var t = total(d); var b = by[d.shop] = by[d.shop] || { n: 0, netto: 0, ust: 0, brutto: 0 }; b.n++; b.netto += t.netto; b.ust += t.ustSum; b.brutto += t.brutto; });
      return '<h1>Berichte</h1><div class="card"><h2>Umsatz nach Shop (Rechnungen, Gutschriften, Stornos)</h2><table><thead><tr><th>Shop</th><th class="r">Belege</th><th class="r">Netto</th><th class="r">USt</th><th class="r">Brutto</th></tr></thead><tbody>' +
        Object.keys(by).map(function (s) { var b = by[s]; return '<tr><td>' + esc(s) + '</td><td class="r">' + b.n + '</td><td class="r">' + eur(b.netto) + '</td><td class="r">' + eur(b.ust) + '</td><td class="r">' + eur(b.brutto) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="card"><h2>Exporte</h2><p class="mut">DATEV-Export, Belegliste CSV und USt-Voranmeldung folgen mit der API-Anbindung.</p><button id="csv">Belegliste als CSV (Testdaten)</button></div>';
    },
    einstellungen: function () {
      var e = db.einst;
      return '<h1>Einstellungen</h1><div class="card"><div class="row"><label class="f"><span>Firmenname</span><input id="ef" value="' + esc(e.firma) + '"></label><label class="f"><span>Zahlungsziel (Tage)</span><input id="ez" type="number" value="' + e.zahlungsziel + '"></label><label class="f"><span>Nummernkreis Rechnungen</span><input id="enk" value="' + esc(e.nummernkreis) + '"></label></div><label class="f" style="flex-direction:row;gap:6px"><input type="checkbox" id="ek"' + (e.kleinunternehmer ? ' checked' : '') + '> Kleinunternehmer (§ 19 UStG)</label><button class="p" id="esave">Speichern</button> <span id="msg" class="mut"></span></div>' +
        '<div class="card"><h2>Weitere Bereiche</h2><p class="mut">Briefpapier und Belegeinstellungen je Shop liegen im Menü unter „Belege“ bzw. „Briefpapier“. Bankdaten werden hier bewusst nicht gespeichert.</p><h2>easybill-API</h2><p class="mut">Noch nicht eingerichtet. Mit API-Schlüssel ersetzen echte Daten diese Testdaten.</p></div>';
    }
  };


  function leer(t, txt, cols) { return '<h1>' + t + '</h1><p class="mut">' + txt + '</p><div class="card" style="padding:0"><table><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody></tbody></table><p class="mut" style="padding:12px">Keine Testeinträge. Wird mit der API-Anbindung gefüllt.</p></div>'; }
  PAGES.alle = function () {
    var rows = db.docs.slice().sort(function (a, b) { return b.datum < a.datum ? -1 : 1; });
    return '<h1>Alle Dokumente</h1><div class="card" style="padding:0"><table><thead><tr><th>Art</th><th>Nummer</th><th>Datum</th><th>Kunde</th><th>Shop</th><th>Status</th><th class="r">Brutto</th></tr></thead><tbody>' +
      rows.map(function (d) { return '<tr class="click" data-go="#' + d.type + '/' + d.id + '"><td>' + esc(TYPES[d.type].one) + '</td><td>' + esc(d.nr) + '</td><td>' + dmy(d.datum) + '</td><td>' + esc(kunde(d.kunde).name) + '</td><td>' + esc(d.shop) + '</td><td>' + st(d.status) + '</td><td class="r">' + eur(total(d).brutto) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };
  PAGES.benachrichtigungen = function () {
    var ue = db.docs.filter(function (d) { return d.status === 'ueberfaellig'; }), en = db.docs.filter(function (d) { return d.status === 'entwurf'; });
    return '<h1>Benachrichtigungen</h1><div class="card"><ul>' + ue.map(function (d) { return '<li>' + esc(TYPES[d.type].one + ' ' + d.nr) + ' ist überfällig.</li>'; }).join('') + en.map(function (d) { return '<li>' + esc(TYPES[d.type].one + ' ' + d.nr) + ' ist noch ein Entwurf.</li>'; }).join('') + '</ul></div>';
  };
  PAGES.schriftverkehr = function () { return leer('Schriftverkehr', 'Briefe und freie Schreiben an Kontakte.', ['Datum', 'Kontakt', 'Betreff', 'Status']); };
  PAGES.archiv = function () { return leer('Archiv', 'Abgeschlossene und archivierte Dokumente.', ['Art', 'Nummer', 'Datum', 'Kunde']); };
  PAGES.postausgang = function () { return leer('Postausgang', 'Per E-Mail oder Post versendete Dokumente.', ['Datum', 'Dokument', 'Empfänger', 'Versandart', 'Status']); };
  PAGES.eingangsbelege = function () { return leer('Belege', 'Eingangsrechnungen und Quittungen (Ausgaben).', ['Datum', 'Lieferant', 'Belegnummer', 'Kategorie', 'Betrag']); };
  PAGES.bank = function () { return leer('Bankkontenabgleich', 'Kontoumsätze mit offenen Rechnungen abgleichen. Bankdaten werden hier nicht gespeichert.', ['Datum', 'Verwendungszweck', 'Betrag', 'Zugeordnet']); };
  PAGES.sepa = function () { return leer('SEPA', 'Lastschriften und Überweisungsdateien.', ['Datum', 'Art', 'Anzahl', 'Summe', 'Status']); };

  function bind(page, arg) {
    root.querySelectorAll('[data-go]').forEach(function (r) { r.onclick = function () { location.hash = r.getAttribute('data-go'); }; });
    root.querySelectorAll('[data-new]').forEach(function (b) { b.onclick = function () { newDoc(b.getAttribute('data-new')); }; });
    var $ = function (id) { return document.getElementById(id); };
    if ($('q')) { var f = function () { var q = $('q').value.toLowerCase(), s = $('fs').value, sh = $('fshop').value; $('rows').querySelectorAll('tr').forEach(function (r) { r.style.display = (!q || r.dataset.q.indexOf(q) >= 0) && (!s || r.dataset.s === s) && (!sh || r.dataset.shop === sh) ? '' : 'none'; }); }; $('q').oninput = f; $('fs').onchange = f; $('fshop').onchange = f; }
    if ($('reset')) $('reset').onclick = function () { if (confirm('Testdaten zurücksetzen?')) { db = seed(); save(); render(); } };
    if (TYPES[page] && arg) {
      var d = db.docs.filter(function (x) { return x.id === +arg; })[0]; if (!d) return;
      var read = function () { d.kunde = +$('dk').value; d.shop = $('dshop').value; d.nr = $('dnr').value; d.datum = $('ddat').value; d.faellig = $('dfae').value; d.status = $('dst').value; d.text = $('dtext').value;
        root.querySelectorAll('tr.pos').forEach(function (r) { var p = d.pos[+r.dataset.i]; r.querySelectorAll('[data-k]').forEach(function (i) { var k = i.dataset.k; p[k] = k === 'text' || k === 'einheit' ? i.value : +i.value; }); }); };
      root.querySelectorAll('.card input, .card select, .card textarea').forEach(function (i) { if (i.id !== 'addart') i.onchange = function () { read(); save(); render(); }; });
      $('addart').onchange = function () { var a = db.artikel.filter(function (x) { return x.id === +$('addart').value; })[0]; if (a) { read(); d.pos.push({ text: a.name, menge: 1, einheit: a.einheit, preis: a.preis, ust: a.ust }); save(); render(); } };
      $('addfree').onclick = function () { read(); d.pos.push({ text: '', menge: 1, einheit: 'Stk', preis: 0, ust: 19 }); save(); render(); };
      root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { read(); d.pos.splice(+b.dataset.del, 1); save(); render(); }; });
      $('dsave').onclick = function () { read(); save(); render(); document.getElementById('msg').textContent = 'Gespeichert (nur in diesem Browser).'; };
      $('dprint').onclick = function () { var w = window.open('', '_blank'); if (!w) return; w.document.write('<html><head><title>' + esc(d.nr) + '</title><link rel="stylesheet" href="rechnungen.css"><style>body{background:#fff}.paper{border:0;box-shadow:none;width:210mm;font-size:11pt}</style></head><body>' + root.querySelector('.paper').outerHTML + '</body></html>'); w.document.close(); setTimeout(function () { w.print(); }, 300); };
      $('dcopy').onclick = function () { read(); newDoc(page, d); };
      $('ddel').onclick = function () { if (confirm('Testbeleg löschen?')) { db.docs = db.docs.filter(function (x) { return x !== d; }); save(); location.hash = '#' + page; } };
      root.querySelectorAll('[data-conv]').forEach(function (b) { b.onclick = function () { read(); save(); newDoc(b.dataset.conv, d); }; });
      if ($('dpay')) $('dpay').onclick = function () { read(); db.zahlungen.push({ id: ++db.nextId, doc: d.id, datum: TODAY, betrag: total(d).brutto, art: 'Überweisung', notiz: 'Testzahlung' }); d.status = 'bezahlt'; save(); render(); };
    }
    if ($('kadd')) $('kadd').onclick = function () { if (!$('kn').value.trim()) return; db.kunden.push({ id: ++db.nextId, nr: 'K-' + (1000 + db.kunden.length + 1), name: $('kn').value, person: $('kp').value, email: $('ke').value, ort: $('ko').value, land: $('kl').value, ustid: $('ku').value }); save(); render(); };
    if ($('aadd')) $('aadd').onclick = function () { if (!$('ab').value.trim()) return; db.artikel.push({ id: ++db.nextId, nr: $('an').value, name: $('ab').value, preis: +$('ap').value || 0, ust: +$('au').value, einheit: $('ae').value }); save(); render(); };
    if ($('esave')) $('esave').onclick = function () { db.einst.firma = $('ef').value; db.einst.zahlungsziel = +$('ez').value || 14; db.einst.nummernkreis = $('enk').value; db.einst.kleinunternehmer = $('ek').checked; save(); $('msg').textContent = 'Gespeichert (nur in diesem Browser).'; };
    if ($('csv')) $('csv').onclick = function () { var l = [['Typ', 'Nummer', 'Datum', 'Kunde', 'Shop', 'Status', 'Netto', 'USt', 'Brutto']].concat(db.docs.map(function (d) { var t = total(d); return [TYPES[d.type].one, d.nr, d.datum, kunde(d.kunde).name, d.shop, STL[d.status], t.netto.toFixed(2), t.ustSum.toFixed(2), t.brutto.toFixed(2)]; })); var b = new Blob(['﻿' + l.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n')], { type: 'text/csv' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'belegliste-testdaten.csv'; a.click(); };
  }
  window.addEventListener('hashchange', render);
  render();
})();
