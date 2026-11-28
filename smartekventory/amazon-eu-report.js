(() => {
  'use strict';
  const pane = document.getElementById('p_umsatz');
  if (!pane) return;
  const section = document.createElement('section');
  section.className = 'card';
  section.setAttribute('aria-labelledby', 'amazon-eu-title');
  section.innerHTML = `<h3 id="amazon-eu-title">Amazon EU · Tagesbericht</h3>
    <p class="note">Artikelumsatz nach Bestelldatum und Amazon-Marktplatz. Datenstand: 28.11.2026; Zeitraum 01.09.–28.11.2026. Der 28.11. ist vorläufig (Export bis 19:36 Uhr MEZ). Kein automatischer Abruf.</p>
    <div class="bar"><label>Von <input id="eu-sales-from" type="date" min="2026-09-01" max="2026-11-28" value="2026-09-01"></label><label>Bis <input id="eu-sales-to" type="date" min="2026-09-01" max="2026-11-28" value="2026-11-28"></label><label>Marktplatz <select id="eu-sales-market"><option value="all">Alle Marktplätze</option></select></label></div>
    <div id="eu-sales-totals" class="tiles" aria-live="polite"></div>
    <p class="note">Nicht stornierte Bestellpositionen einschließlich offener Bestellungen; Artikelpreise ohne Versand. Erstattungen sind nicht abgezogen; Steuerbehandlung ist nicht bestätigt. Bei einzelnen Positionen fehlen Preis oder Währung. Ein Nullwert bedeutet: kein bezifferter Wert im Bericht. Währungen werden nicht umgerechnet.</p>
    <p id="eu-sales-status" class="note" role="status">Tagesbericht wird geladen …</p>
    <div style="overflow:auto;max-height:32rem"><table style="width:100%;border-collapse:collapse"><thead><tr><th scope="col">Datum</th><th scope="col">Marktplatz</th><th scope="col">Artikelumsatz</th></tr></thead><tbody id="eu-sales-rows"></tbody></table></div>`;
  pane.append(section);
  const el = id => section.querySelector('#' + id);
  const names = {'Amazon.de':'Deutschland','Amazon.fr':'Frankreich','Amazon.it':'Italien','Amazon.es':'Spanien','Amazon.com.be':'Belgien','Amazon.nl':'Niederlande','Amazon.ie':'Irland','Amazon.se':'Schweden','Amazon.pl':'Polen'};
  const money = (cents, currency) => new Intl.NumberFormat('de-DE', {style:'currency', currency}).format(cents / 100);
  let report;
  function render() {
    const from = el('eu-sales-from').value, to = el('eu-sales-to').value, market = el('eu-sales-market').value;
    const status = el('eu-sales-status'), table = el('eu-sales-rows'), cards = el('eu-sales-totals');
    table.replaceChildren(); cards.replaceChildren();
    if (!report) return;
    if (!from || !to || from > to || from < report.start || to > report.end) { status.textContent = 'Bitte einen gültigen Zeitraum innerhalb des Datenstands auswählen.'; return; }
    const selected = report.columns.map((key, i) => ({key, i})).filter(c => market === 'all' || c.key === market);
    const totals = {}, fragment = document.createDocumentFragment();
    report.days.filter(d => d.date >= from && d.date <= to).slice().reverse().forEach(day => selected.forEach(c => {
      const [channel, currency] = c.key.split(' '), value = day.values[c.i];
      totals[currency] = (totals[currency] || 0) + value;
      const tr = document.createElement('tr');
      [day.date.split('-').reverse().join('.'), names[channel] || channel, money(value,currency)].forEach(text => { const td=document.createElement('td'); td.textContent=text; td.style.padding='8px'; tr.append(td); });
      fragment.append(tr);
    }));
    table.append(fragment);
    Object.entries(totals).forEach(([currency,value]) => { const card=document.createElement('div'); card.className='tile'; const label=document.createElement('span'); label.textContent='Summe '+currency; const total=document.createElement('b'); total.textContent=money(value,currency); card.append(label,total); cards.append(card); });
    status.textContent = `Quelle: ${report.source} · ${from.split('-').reverse().join('.')} bis ${to.split('-').reverse().join('.')}`;
  }
  ['eu-sales-from','eu-sales-to','eu-sales-market'].forEach(id => el(id).addEventListener('change',render));
  fetch('amazon-eu-data.php', {credentials:'same-origin',cache:'no-store'}).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(data => {
    if (!Array.isArray(data.days) || !Array.isArray(data.columns)) throw Error();
    report=data;
    data.columns.forEach(key => { const [channel,currency]=key.split(' '), option=document.createElement('option'); option.value=key; option.textContent=`${names[channel] || channel} (${currency})`; el('eu-sales-market').append(option); });
    render();
  }).catch(() => { el('eu-sales-status').textContent='Der Amazon-EU-Tagesbericht konnte nicht geladen werden.'; });
})();
