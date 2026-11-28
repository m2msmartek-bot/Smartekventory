/* Smartekventory: wandelt CSV-Exporte (simventory, Amazon) in die Datensätze der Oberfläche um.
   Läuft im Browser; getestet gegen Node. Jede Funktion bekommt den CSV-Text und liefert ein Datenobjekt. */
(function (root) {
  'use strict';

  // ---- CSV lesen (Trennzeichen automatisch, Anführungszeichen, BOM)
  function parse(text) {
    text = String(text).replace(/^﻿/, '');
    // eBay-Zahlungsberichte enthalten vor der eigentlichen Kopfzeile einen Vorspann.
    const paymentHeader = /^Datum der Transaktionserstellung;Typ;Bestellnummer;/m.exec(text);
    if (paymentHeader) text = text.slice(paymentHeader.index);
    // Trennzeichen aus der ersten Zeile, die überhaupt welche enthält: eBay-Berichte haben Hinweiszeilen davor
    let sc = 0, cc = 0;
    for (const z of text.split(/\r?\n/, 8)) {
      const a = (z.match(/;/g) || []).length, b = (z.match(/,/g) || []).length;
      if (a + b >= 2) { sc = a; cc = b; break; }
    }
    const d = sc > cc ? ';' : ',';
    const rows = []; let r = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === d) { r.push(f); f = ''; }
      else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f !== '' || r.length) { r.push(f); rows.push(r); }
    // eBay-Berichte haben Vorspannzeilen: erste Zeile mit mindestens 3 gefüllten Zellen ist die Kopfzeile
    let hi = 0;
    for (let i = 0; i < Math.min(6, rows.length); i++) {
      if (rows[i].filter(c => String(c).trim() !== '').length >= 3) { hi = i; break; }
    }
    const head = rows[hi] || [];
    return { head, rows: rows.slice(hi + 1).filter(x => x.length > 1 || (x[0] || '').trim() !== ''), delim: d };
  }
  function objs(p) { return p.rows.map(r => { const o = {}; p.head.forEach((h, i) => { o[h] = r[i] === undefined ? '' : r[i]; }); return o; }); }

  // ---- Zahlen
  const de = s => { s = String(s == null ? '' : s).trim().replace(/[%\s€]/g, ''); if (!s) return 0; const n = parseFloat(s.replace(/\./g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
  const en = s => { const n = parseFloat(String(s == null ? '' : s).trim()); return isNaN(n) ? 0 : n; };
  const r2 = x => +(+x).toFixed(2);
  const iso = s => { const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(s); return m ? m[3] + '-' + m[2] + '-' + m[1] : s; };
  const sku = s => String(s).replace(/^="?/, '').replace(/"$/, '');
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  // ---- Umwandler je Datensatz
  // eBay: Werbeberichte nutzen 1234.56, Bestellberichte 1.234,56
  // Erkennt 1.234,56 (deutsch), 1,770.85 (englisch) und 515416 (ohne Trenner).
  // Sind beide Zeichen da, ist das letzte das Dezimaltrennzeichen; sonst gilt: genau drei Ziffern dahinter = Tausendertrenner.
  const num = s => {
    s = String(s == null ? '' : s).replace(/[^\d,.\-]/g, '').trim();
    if (!s) return 0;
    const lc = s.lastIndexOf(','), lp = s.lastIndexOf('.');
    let dez = '';
    if (lc >= 0 && lp >= 0) dez = lc > lp ? ',' : '.';
    else if (lc >= 0) dez = (s.length - lc - 1 === 3 && lc > 0) ? '' : ',';
    else if (lp >= 0) dez = (s.length - lp - 1 === 3 && lp > 0) ? '' : '.';
    let t = s;
    if (dez === ',') t = t.replace(/\./g, '').replace(',', '.');
    else if (dez === '.') t = t.replace(/,/g, '');
    else t = t.replace(/[.,]/g, '');
    const n = parseFloat(t);
    return isNaN(n) ? 0 : n;
  };
  const MON = { jan:1, feb:2, mar:3, mrz:3, apr:4, may:5, mai:5, jun:6, jul:7, aug:8, sep:9, oct:10, okt:10, nov:11, dec:12, dez:12 };
  // "19. Nov 2026" und "27-Nov-26" nach JJJJ-MM-TT
  const eDate = v => {
    const t = String(v == null ? '' : v).trim();
    let m = /^(\d{1,2})\.?\s*[-\s]\s*([A-Za-zäöü]{3,})\.?\s*[-\s]\s*(\d{2,4})$/.exec(t);
    if (!m) return '';
    const mo = MON[m[2].slice(0, 3).toLowerCase()];
    if (!mo) return '';
    let y = +m[3]; if (y < 100) y += 2000;
    return y + '-' + String(mo).padStart(2, '0') + '-' + m[1].padStart(2, '0');
  };
  const ratio = (a, b) => (b ? r2(a / b * 10000) / 10000 : 0);

  const conv = {};

  conv.revenue = function (text) {
    const o = objs(parse(text));
    const g = o.find(x => x['Datentyp'] === 'GESAMT');
    const rows = o.filter(x => x['Datentyp'] === 'SKU');
    const out = {};
    out.revenue = rows.map(x => ({
      sku: x['SKU'], titel: x['Titel'].slice(0, 90), mp: x['Marktplätze (Zeile)'].replace(/Amazon\./g, ''),
      umsatz: de(x['Umsatz']), netto: de(x['Netto Umsatz']), adrev: de(x['Werbeumsatz']), halo: de(x['Halo Umsatz']),
      org: de(x['Organischer Umsatz']), einheiten: de(x['Einheiten']), vk: de(x['Ø VK']), einkauf: de(x['Einkauf']),
      retouren: de(x['Retouren']), adcost: de(x['Werbekosten']), gebuehren: de(x['Gebühren']), profit: de(x['Profit']),
      best: de(x['Bestellungen']), bsr: x['BSR Rang in Unterkategorie'] === '' ? 0 : de(x['BSR Rang in Unterkategorie']),
      bsrkat: x['BSR Unterkategorie Name']
    }));
    if (g) {
      const k = {};
      ['Umsatz', 'Netto Umsatz', 'Werbeumsatz', 'Halo Umsatz', 'Organischer Umsatz', 'Einheiten', 'Ø VK', 'Einkauf', 'Retouren', 'Werbekosten', 'Gebühren', 'Profit', 'Bestellungen'].forEach(n => { k[n] = de(g[n]); });
      k.start = g['Start']; k.ende = g['Ende']; k.quelle = 'simventory revenue_export';
      out.kpi = k;
      out._period = { start: g['Start'], ende: g['Ende'], label: g['Zeitraum'] };
    }
    return out;
  };

  conv.campaigns = function (text) {
    return { ads_campaigns: objs(parse(text)).map(x => ({ name: x['Kampagnenname'], impr: de(x['Impressionen']), klicks: de(x['Klicks']), spend: de(x['Ausgaben']), sales: de(x['Werbeumsatz (7 Tage)']), kaeufe: de(x['Käufe (7 Tage)']), land: x['Land'] })) };
  };

  conv.terms = function (text) {
    return { ads_terms: objs(parse(text)).map(x => ({ term: x['Suchbegriff'], impr: de(x['Impressionen']), klicks: de(x['Klicks']), spend: de(x['Ausgaben']), sales: de(x['Umsatz (30 T.)']), kaeufe: de(x['Käufe (30 T.)']), camp: x['Top-Kampagne'] })) };
  };

  conv.advertised = function (text) {
    const o = objs(parse(text)), sk = {}, dd = {}, ds = {};
    o.forEach(x => {
      const sp = de(x['Ausgaben']), sa = de(x['Werbeumsatz (direkt, 7 Tage)']);
      const a = sk[x['SKU']] || (sk[x['SKU']] = [0, 0]); a[0] += sp; a[1] += sa;
      const d = iso(x['Datum']); const b = dd[d] || (dd[d] = [0, 0]); b[0] += sp; b[1] += sa;
      const j = d + '\u0001' + x['SKU']; const c = ds[j] || (ds[j] = [0, 0]); c[0] += sp; c[1] += sa;
    });
    return {
      ads_sku_daily: Object.keys(ds).sort(cmp).map(k => { const p = k.split('\u0001'); return { d: p[0], sku: p[1], spend: r2(ds[k][0]), sales: r2(ds[k][1]) }; }),
      ads_sku: Object.keys(sk).sort(cmp).map(k => ({ sku: k, spend: r2(sk[k][0]), sales: r2(sk[k][1]) })),
      ads_daily: Object.keys(dd).sort(cmp).map(k => ({ d: k, spend: r2(dd[k][0]), sales: r2(dd[k][1]) }))
    };
  };

  conv.feesSummary = function (text) {
    return { fees_summary: objs(parse(text)).map(x => ({ typ: x['Ereignistyp'], gebuehr: x['Gebührentyp'], brutto: de(x['Brutto']), netto: de(x['Netto']), menge: de(x['Gesamtmenge']) })) };
  };

  conv.feesDetails = function (text) {
    const g = {}, h = {};
    objs(parse(text)).forEach(x => {
      const d = iso(x['Datum']), t = x['Ereignistyp'];
      const k = d + '\u0001' + t; g[k] = (g[k] || 0) + de(x['Betrag']);
      const j = k + '\u0001' + x['Gebührentyp'];
      const a = h[j] || (h[j] = { d: d, typ: t, geb: x['Gebührentyp'], brutto: 0, ust: 0, menge: 0 });
      a.brutto += de(x['Betrag']); a.ust += de(x['USt']); a.menge += de(x['Menge']);
    });
    return {
      fees_daily: Object.keys(g).sort(cmp).map(k => { const p = k.split('\u0001'); return { d: p[0], typ: p[1], v: r2(g[k]) }; }),
      fees_detail: Object.keys(h).sort(cmp).map(k => { const a = h[k]; return { d: a.d, typ: a.typ, geb: a.geb, brutto: r2(a.brutto), ust: r2(a.ust), menge: r2(a.menge) }; })
    };
  };

  conv.inventory = function (text) {
    return {
      inventory: objs(parse(text)).map(x => ({
        sku: sku(x['SKU']), asin: x['ASIN'], titel: x['Titel'].slice(0, 90), verf: de(x['Verfügbar']), res: de(x['Reserviert']), inb: de(x['Inbound']),
        pruef: de(x['Wird geprüft']), unf: de(x['Nicht verkaufbar']), ges: de(x['Gesamt']), ek: de(x['EK netto (EUR)']), wert: de(x['Inventurwert (EUR)']),
        wert_unf: de(x['davon nicht verkaufbar (EUR)']), hinweis: x['Hinweis']
      }))
    };
  };

  conv.issues = function (text) {
    const rows = objs(parse(text)).filter(x => (x['Erledigt'] || '').toLowerCase() !== 'ja');
    const rel = x => de(x['Relevanz (Brutto-Umsatz 6 Monate in EUR)']);
    rows.sort((a, b) => rel(b) - rel(a));
    return {
      issues: rows.slice(0, 300).map(x => ({
        asin: x['ASIN'], sku: x['SKU'], name: x['Produktname'].slice(0, 80), bestand: de(x['Bestand']), grad: x['Schweregrad'], code: x['Code'],
        msg: x['Meldung'].slice(0, 160), risk: x['Removal-Risiko'], rel: rel(x)
      }))
    };
  };

  // simventory-Produktexport: nur Artikel mit Verkäufen (Turnover > 0)
  conv.sim = function (text) {
    const all = objs(parse(text));
    const keep = all.filter(x => de(x['Turnover']) > 0);
    const last = {};
    all.forEach(x => { last[x['ASIN']] = x; });
    return {
      sim: keep.map(x => ({ name: x['Name'].slice(0, 90), asin: x['ASIN'], sku: x['SKU'], preis: de(x['Preis']), ek: de(x['EK']), vk: de(x['Turnover']), bestand: de(x['Bestand']), eingang: de(x['Eingang']), lager: de(x['Lagerkosten']), kat: x['BSR Hauptkategorie Name'] })),
      _simLast: last, _simKeep: new Set(keep.map(x => x['ASIN']))
    };
  };

  // Amazon-Restock-Bericht: je ASIN über alle Länder und SKUs summiert
  conv.restock = function (text) {
    const M = {};
    objs(parse(text)).forEach(x => {
      const k = x['ASIN']; if (!k) return;
      const o = M[k] || (M[k] = { asin: k, name: x['Product Name'].slice(0, 90), sku: x['Merchant SKU'], u30: 0, avail: 0, inb: 0, tot: 0, rec: 0, alert: '', ek: 0 });
      o.u30 += en(x['Units Sold Last 30 Days']); o.avail += en(x['Available']); o.inb += en(x['Inbound']); o.tot += en(x['Total Units']); o.rec += en(x['Recommended replenishment qty']);
      const al = x['Alert']; if (al === 'out_of_stock' || (al === 'low_stock' && o.alert !== 'out_of_stock')) o.alert = al;
    });
    return { _restock: M };
  };

  // Restock und simventory verbinden: Name, SKU, EK aus simventory; nur Artikel mit Verkauf, Empfehlung oder 30-Tage-Absatz
  function joinAmz(restock, simLast, simKeep) {
    const out = [];
    Object.keys(restock).sort(cmp).forEach(a => {
      const o = restock[a], s = simLast[a]; if (!s) return;
      if (!(simKeep.has(a) || o.rec > 0 || o.u30 > 0)) return;
      out.push({ asin: a, name: s['Name'].slice(0, 90), sku: s['SKU'], u30: o.u30, avail: o.avail, inb: o.inb, tot: o.tot, rec: o.rec, alert: o.alert, ek: de(s['EK']) });
    });
    return out;
  }

  // ---- eBay
  // Bestellungen: Artikelzeilen, Käuferdaten werden bewusst nicht übernommen
  conv.ebaySales = function (text) {
    const o = objs(parse(text)).filter(x => String(x['Artikelnummer'] || '').trim());
    return {
      ebay_sales: o.map(x => ({
        d: eDate(x['Verkauft am']) || eDate(x['Zahlungsdatum']),
        item: String(x['Artikelnummer']).trim(),
        sku: String(x['Bestandseinheit'] || '').trim(),
        titel: String(x['Angebotstitel'] || '').slice(0, 90),
        anz: num(x['Anzahl']) || 1,
        vk: num(x['Verkauft für']),
        versand: num(x['Verpackung und Versand']),
        gesamt: num(x['Gesamtbetrag']),
        mwst: num(x['Inklusive MwSt.-Satz']),
        ads: /ja|yes/i.test(x['Verkauft über Anzeigen'] || '') ? 1 : 0
      })).filter(x => x.d)
    };
  };

  // Aktive Angebote
  conv.ebayListings = function (text) {
    return {
      ebay_listings: objs(parse(text)).map(x => ({
        item: String(x['Item number'] || '').trim(),
        sku: String(x['Custom label (SKU)'] || '').trim(),
        titel: String(x['Title'] || '').slice(0, 90),
        preis: num(x['Current price']) || num(x['Start price']),
        menge: num(x['Available quantity']),
        verkauft: num(x['Sold quantity']),
        beobachter: num(x['Watchers']),
        format: String(x['Format'] || ''),
        kat: String(x['eBay category 1 name'] || ''),
        start: eDate(x['Start date'])
      })).filter(x => x.item)
    };
  };

  // Werbung: Kampagnen
  conv.ebayAdsCampaign = function (text) {
    return {
      ebay_ads_campaign: objs(parse(text)).map(x => {
        const spend = num(x['Anzeigengebühren (in Rechnungswährung) ']) || num(x['Anzeigengebühren (in Rechnungswährung)']);
        const sales = num(x['Umsatz (in Rechnungswährung) ']) || num(x['Umsatz (in Rechnungswährung)']);
        const impr = num(x['Impressions ']) || num(x['Impressions']);
        const klicks = num(x['Klicks ']) || num(x['Klicks']);
        return {
          name: String(x['Name der Kampagne'] || '').slice(0, 70),
          id: String(x['Kampagnen-ID'] || ''),
          status: String(x['Status'] || x['Status '] || '').trim(),
          strategie: String(x['Targeting-Strategie'] || ''),
          budget: num(x['Tagesbudget']),
          impr: impr, klicks: klicks, stueck: num(x['Verkaufte Stückzahl ']) || num(x['Verkaufte Stückzahl']),
          spend: r2(spend), sales: r2(sales),
          ctr: ratio(klicks, impr), acos: ratio(spend, sales), cpc: sales || klicks ? r2(klicks ? spend / klicks : 0) : 0,
          von: eDate(x['Startdatum']), bis: eDate(x['Enddatum'])
        };
      }).filter(x => x.id)
    };
  };

  // Werbung je Angebot: die Berichte „Angebot“ beider Kampagnenarten
  function adListing(x) {
    const spend = num(x['Anzeigengebühren (in Rechnungswährung) ']) || num(x['Anzeigengebühren (in Rechnungswährung)']);
    const sales = num(x['Gesamtumsatz mit Anzeigen (in Rechnungswährung) ']) || num(x['Gesamtumsatz mit Anzeigen (in Rechnungswährung)'])
               || num(x['Umsatz (in Rechnungswährung) ']) || num(x['Umsatz (in Rechnungswährung)']);
    const impr = num(x['Anzeigen-Impressions (über Platzierungen bei eBay) ']) || num(x['Anzeigen-Impressions (über Platzierungen bei eBay)'])
              || num(x['Impressions ']) || num(x['Impressions']);
    const klicks = num(x['Anzeigen-Klicks insgesamt ']) || num(x['Anzeigen-Klicks insgesamt']) || num(x['Klicks ']) || num(x['Klicks']);
    const stueck = num(x['Verkauft mit Anzeigen - Gesamtstückzahl ']) || num(x['Verkauft mit Anzeigen - Gesamtstückzahl'])
                || num(x['Verkaufte Stückzahl ']) || num(x['Verkaufte Stückzahl']);
    return {
      item: String(x['Artikelnr.'] || '').trim(),
      titel: String(x['Titel'] || '').slice(0, 90),
      kampagne: String(x['Name der Kampagne'] || '').slice(0, 60),
      preis: num(x['Preis (aktueller oder zuletzt angegebener)']),
      menge: num(x['Verfügbare Stückzahl']),
      impr: impr, klicks: klicks, stueck: stueck,
      spend: r2(spend), sales: r2(sales),
      ctr: ratio(klicks, impr), acos: ratio(spend, sales),
      org_klicks: num(x['Organische Klicks']), org_impr: num(x['Organische Impressions']),
      org_stueck: num(x['Organisch verkauft - Stückzahl ']) || num(x['Organisch verkauft - Stückzahl'])
    };
  }
  conv.ebayAdsListing = function (text) {
    return { ebay_ads_listing: objs(parse(text)).map(adListing).filter(x => x.item) };
  };

  // Werbung: Keywords
  conv.ebayAdsKeyword = function (text) {
    return {
      ebay_ads_keyword: objs(parse(text)).map(x => {
        const spend = num(x['Anzeigengebühren (in Rechnungswährung) ']) || num(x['Anzeigengebühren (in Rechnungswährung)']);
        const sales = num(x['Umsatz (in Rechnungswährung) ']) || num(x['Umsatz (in Rechnungswährung)']);
        const impr = num(x['Impressions ']) || num(x['Impressions']);
        const klicks = num(x['Klicks ']) || num(x['Klicks']);
        return {
          kw: String(x['Keyword des Verkäufers'] || '').slice(0, 70),
          typ: String(x['Keyword-Übereinstimmungstyp'] || ''),
          kampagne: String(x['Name der Kampagne'] || '').slice(0, 60),
          gebot: num(x['Gebot']) || num(x['Keyword-Gebot']),
          impr: impr, klicks: klicks, stueck: num(x['Verkaufte Stückzahl ']) || num(x['Verkaufte Stückzahl']),
          spend: r2(spend), sales: r2(sales), ctr: ratio(klicks, impr), acos: ratio(spend, sales)
        };
      }).filter(x => x.kw)
    };
  };

  // Werbung: Suchanfragen
  conv.ebayAdsTerm = function (text) {
    return {
      ebay_ads_term: objs(parse(text)).map(x => {
        const spend = num(x['Anzeigengebühren (in Rechnungswährung) ']) || num(x['Anzeigengebühren (in Rechnungswährung)']);
        const sales = num(x['Umsatz (in Rechnungswährung) ']) || num(x['Umsatz (in Rechnungswährung)']);
        const impr = num(x['Impressions ']) || num(x['Impressions']);
        const klicks = num(x['Klicks ']) || num(x['Klicks']);
        return {
          term: String(x['Suchanfrage'] || '').slice(0, 70),
          kw: String(x['Keyword des Verkäufers'] || '').slice(0, 60),
          kampagne: String(x['Name der Kampagne'] || '').slice(0, 60),
          impr: impr, klicks: klicks, stueck: num(x['Verkaufte Stückzahl ']) || num(x['Verkaufte Stückzahl']),
          spend: r2(spend), sales: r2(sales), ctr: ratio(klicks, impr), acos: ratio(spend, sales)
        };
      }).filter(x => x.term)
    };
  };

  // ---- Dateityp an der Kopfzeile erkennen
  // ---- eBay: Transaktionsbericht (Gebuehren)
  // Die Spalten dieses Berichts unterscheiden sich je nach Konto und Variante,
  // deshalb werden sie ueber Namensmuster gesucht statt ueber feste Namen.
  const spalte = (head, ...muster) => {
    for (const m of muster) {
      const i = head.findIndex(c => m.test(String(c == null ? '' : c).trim()));
      if (i >= 0) return i;
    }
    return -1;
  };

  // Datum in allen Schreibweisen, die eBay in Berichten verwendet
  const aDate = v => {
    const t = String(v == null ? '' : v).trim();
    if (!t) return '';
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
    if (m) return m[1] + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[3]).padStart(2, '0');
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(t);
    if (m) { let y = +m[3]; if (y < 100) y += 2000; return y + '-' + String(+m[2]).padStart(2, '0') + '-' + String(+m[1]).padStart(2, '0'); }
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t);
    if (m) { const a = +m[1], b = +m[2]; const tag = a > 12 ? a : b, mo = a > 12 ? b : a; return m[3] + '-' + String(mo).padStart(2, '0') + '-' + String(tag).padStart(2, '0'); }
    m = /^([A-Za-z\u00e4\u00f6\u00fc]{3,})\.?\s+(\d{1,2}),?\s+(\d{2,4})/.exec(t);
    if (m) { const mo = MON[m[1].slice(0, 3).toLowerCase()]; if (mo) { let y = +m[3]; if (y < 100) y += 2000; return y + '-' + String(mo).padStart(2, '0') + '-' + String(+m[2]).padStart(2, '0'); } }
    return eDate(t.split(/[\sT]\d{1,2}:/)[0].trim());
  };

  conv.ebayFees = function (text) {
    const p = parse(text), H = p.head;
    if (H.includes('Datum der Transaktionserstellung') && H.includes('Transaktionswährung')) {
      const at = n => H.indexOf(n), date = at('Datum der Transaktionserstellung'), type = at('Typ'), currency = at('Transaktionswährung'), amount = at('Betrag abzügl. Kosten'), description = at('Beschreibung');
      const names = ['Fixer Anteil der Verkaufsprovision', 'Variabler Anteil der Verkaufsprovision', 'Gebühr für gesetzliche Betriebskosten', 'Gebühr für sehr hohe Quote an „nicht wie beschriebenen Artikeln“', 'Gebühr für unterdurchschnittlichen Servicestatus', 'Internationale Gebühr'];
      if (type < 0 || amount < 0 || names.some(n => at(n) < 0)) throw new Error('Der eBay-Bericht enthält nicht alle benötigten Gebührenspalten.');
      const agg = {}, currencies = new Map(), order = at('Bestellnummer');
      p.rows.forEach(r => { const id=r[order], cur=r[currency]; if(id && id!=='--' && cur && cur!=='--') { const set=currencies.get(id)||new Set(); set.add(cur); currencies.set(id,set); } });
      function add(d, typ, value, currencyValue) {
        if (!value || value === '--') return;
        if (!/^-?\d+(?:[.,]\d+)?$/.test(value.trim())) throw new Error('Ein Gebührenbetrag ist nicht lesbar.');
        const v = Number(value.replace(',', '.')); if (!v) return;
        if (currencyValue !== 'EUR') throw new Error('Gebühren in einer anderen oder unbekannten Währung können nicht zusammen mit EUR ausgewertet werden.');
        const key = d + '\u0001' + typ + '\u0001' + (v < 0 ? '-' : '+'), a = agg[key] || (agg[key] = {d, typ, betrag:0, anz:0}); a.betrag += v; a.anz++;
      }
      p.rows.forEach(r => {
        const d = aDate(r[date]); if (!d) throw new Error('Ein Transaktionsdatum ist nicht lesbar.');
        const known=currencies.get(r[order]); const cur=(r[currency] && r[currency]!=='--')?r[currency]:(known && known.size===1 ? [...known][0] : '');
        names.forEach(n => add(d, n, r[at(n)], cur));
        if (r[type] === 'Andere Gebühr' || (r[type] === 'Anpassung' && /gebühr/i.test(r[description] || ''))) add(d, (r[description] || 'Andere Gebühr').replace(/\s*[:：].*$/, '').trim().slice(0,60), r[amount], cur);
      });
      return {ebay_fees: Object.values(agg).map(a => ({...a, betrag:r2(a.betrag)})).sort((a,b)=>cmp(a.d,b.d))};
    }
    const iD = spalte(H, /transaktionserstellungsdatum/i, /buchungsdatum/i, /^datum$/i, /datum/i);
    const iT = spalte(H, /^transaktionstyp/i, /geb\u00fchrenart/i, /geb\u00fchrentyp/i, /buchungsart/i, /^typ$/i, /^typ\b/i, /^art$/i, /beschreibung/i);
    const iN = spalte(H, /nettotransaktionsbetrag/i, /^nettobetrag/i, /^netto/i);
    const iG = spalte(H, /geb\u00fchren insgesamt/i, /gesamtgeb\u00fchren/i, /^geb\u00fchrenbetrag/i, /^geb\u00fchren/i);
    const iB = spalte(H, /bruttotransaktionsbetrag/i, /^bruttobetrag/i, /^betrag/i, /^summe/i);
    const iW = iN >= 0 ? iN : (iG >= 0 ? iG : iB);
    if (iD < 0 || iW < 0) return { ebay_fees: [] };
    // Reine Gebuehrenspalte: dort stehen Kosten als positive Zahl und muessen gedreht werden.
    const dreh = iW === iG && iN < 0;
    const agg = {};
    p.rows.forEach(r => {
      const d = aDate(r[iD]);
      if (!d) return;
      let b = num(r[iW]);
      if (!b) return;
      if (dreh && b > 0) b = -b;
      let typ = iT >= 0 ? String(r[iT] == null ? '' : r[iT]).trim() : '';
      if (!typ) typ = 'Ohne Angabe';
      const k = d + '|' + typ;
      const a = agg[k] || (agg[k] = { d: d, typ: typ.slice(0, 60), betrag: 0 });
      a.betrag += b;
    });
    return {
      ebay_fees: Object.values(agg).map(a => ({ d: a.d, typ: a.typ, betrag: r2(a.betrag) }))
        .sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0)
    };
  };

  function detect(text) {
    const h = parse(text).head.join('|');
    if (h.includes('Datentyp') && h.includes('Organischer Umsatz')) return 'revenue';
    if (h.includes('Suchbegriff')) return 'terms';
    if (h.startsWith('Kampagnenname') && h.includes('Impressionen')) return 'campaigns';
    if (h.includes('Datum') && h.includes('Werbeumsatz (direkt, 7 Tage)')) return 'advertised';
    if (h.includes('Gesamtmenge') && h.includes('Gebührentyp')) return 'feesSummary';
    if (h.includes('Beschreibung von Amazon') && h.includes('Ereignistyp')) return 'feesDetails';
    if (h.includes('Inventurwert (EUR)')) return 'inventory';
    if (h.includes('Removal-Risiko')) return 'issues';
    if (h.includes('Prepcenter') && h.includes('Lagerkosten')) return 'sim';
    if (h.includes('Recommended replenishment qty')) return 'restock';
    // eBay
    if (h.includes('Verkaufsprotokollnummer') && h.includes('Bestandseinheit')) return 'ebaySales';
    if (h.includes('Item number') && h.includes('Custom label (SKU)')) return 'ebayListings';
    if (h.includes('Kampagnen-ID') && h.includes('Tagesbudget')) return 'ebayAdsCampaign';
    if (h.includes('Suchanfrage') && h.includes('Kampagnen-ID')) return 'ebayAdsTerm';
    if (h.includes('Keyword des Verkäufers') && h.includes('Kampagnen-ID') && !h.includes('Artikelnr.')) return 'ebayAdsKeyword';
    if (h.includes('Artikelnr.') && h.includes('Kampagnen-ID')) return 'ebayAdsListing';
    // Transaktionsbericht. Amazon hat einen aehnlich benannten Bericht, der hier nicht gemeint ist.
    if (h.includes('Datum der Transaktionserstellung') && h.includes('Transaktionswährung') && h.includes('Fixer Anteil der Verkaufsprovision')) return 'ebayFees';
    if (!h.includes('Amazon-Geb\u00fchren') && !h.includes('Produktdetails') && !h.includes('Gesamtmenge')
      && (h.includes('Transaktionstyp') || h.includes('Geb\u00fchrenart') || h.includes('Nettobetrag')
        || h.includes('Bruttotransaktionsbetrag') || h.includes('Transaktionserstellungsdatum'))) return 'ebayFees';
    return null;
  }

  const LABEL = {
    revenue: 'Umsatz (simventory revenue_export)', campaigns: 'Werbekampagnen', terms: 'Suchbegriffe', advertised: 'Beworbene Produkte',
    feesSummary: 'Gebühren-Zusammenfassung', feesDetails: 'Gebühren-Details', inventory: 'FBA-Inventur', issues: 'Listing-Probleme',
    sim: 'simventory-Produktexport', restock: 'Amazon-Restock-Bericht',
    ebaySales: 'eBay-Bestellungen', ebayListings: 'eBay-Angebote', ebayAdsCampaign: 'eBay-Werbung: Kampagnen',
    ebayAdsListing: 'eBay-Werbung: Angebote', ebayAdsKeyword: 'eBay-Werbung: Keywords', ebayAdsTerm: 'eBay-Werbung: Suchanfragen',
    ebayFees: 'eBay-Transaktionsbericht (Geb\u00fchren)'
  };

  // Kurzinfo ohne die ganze Datei zu lesen: Berichtszeitraum und Variante
  function info(text) {
    const kopf = String(text).slice(0, 6000);
    const start = /^Startdatum;(\d{2})\.(\d{2})\.(\d{4})/m.exec(kopf), end = /^Enddatum;(\d{2})\.(\d{2})\.(\d{4})/m.exec(kopf);
    if (start && end && /^Datum der Transaktionserstellung;Typ;Bestellnummer;/m.test(kopf)) return {von:start[3]+'-'+start[2]+'-'+start[1],bis:end[3]+'-'+end[2]+'-'+end[1],variante:''};
    const p = parse(kopf);
    const h = p.head.join('|');
    const variante = /Anzeigen-Impressions \(über/.test(h) ? 'basis' : 'premium';
    let von = '', bis = '';
    const iv = p.head.findIndex(c => String(c).trim() === 'Startdatum');
    const ib = p.head.findIndex(c => String(c).trim() === 'Enddatum');
    const z = p.rows.find(r => r.length > 3);
    if (z && iv >= 0) von = eDate(z[iv]);
    if (z && ib >= 0) bis = eDate(z[ib]);
    return { von, bis, variante };
  }

  root.SMK = { parse, detect, conv, joinAmz, LABEL, de, r2, num, eDate, info };
  if (typeof module !== 'undefined') module.exports = root.SMK;
})(typeof window !== 'undefined' ? window : globalThis);
