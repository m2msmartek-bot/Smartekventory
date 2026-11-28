/* Amazon-Umsatz: Auswahl vollständiger Exportzeiträume, einschließlich Altbestand.
 * Öffentlicher Vertrag: mount({host, render, read?}); render erhält {kpi, rows}.
 * Keine Aufteilung oder Addition aggregierter Exporte; keine Datenänderung.
 */
(function (root) {
  'use strict';
  const presets = [7, 30, 90];
  const format = value => value.split('-').reverse().join('.');
  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const time = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
  }
  function period(start, end) {
    const a = date(start), b = date(end);
    if (a === null || b === null || a > b) return null;
    return {s: start, e: end, key: start + '|' + end, days: (b - a) / 86400000 + 1};
  }
  function validData(data, expected) {
    const found = data && data.kpi && period(data.kpi.start, data.kpi.ende);
    return found && Array.isArray(data.rows) && (!expected || found.key === expected.key);
  }
  async function readJson(url) {
    const response = await fetch(url, {credentials: 'same-origin', cache: 'no-store'});
    if (!response.ok) throw new Error('Export nicht lesbar');
    return response.json();
  }
  async function mount({host, render, read = readJson}) {
    const doc = host.ownerDocument || root.document;
    function element(tag, text, id) {
      const node = doc.createElement(tag);
      if (text) node.textContent = text;
      if (id) node.id = id;
      return node;
    }
    const status = element('span', 'Zeiträume werden geladen …', 'u_period_status');
    status.className = 'note'; status.style = 'margin:0'; status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    host.replaceChildren(status);
    const [index, legacy] = await Promise.all([
      read('data/revenue_index.php').catch(() => []),
      Promise.all([read('data/kpi.php'), read('data/revenue.php')])
        .then(([kpi, rows]) => ({kpi, rows})).catch(() => null)
    ]);
    const byKey = new Map();
    if (validData(legacy)) {
      const p = period(legacy.kpi.start, legacy.kpi.ende);
      byKey.set(p.key, {...p, legacy});
    }
    if (Array.isArray(index)) index.forEach(entry => {
      const p = entry && period(entry.s, entry.e);
      if (p) byKey.set(p.key, {...byKey.get(p.key), ...p, indexed: true});
    });
    const periods = [...byKey.values()].sort((a, b) => b.e.localeCompare(a.e) || b.s.localeCompare(a.s));
    if (!periods.length) {
      status.setAttribute('role', 'alert');
      status.textContent = 'Keine lesbaren Amazon-Umsatzdaten vorhanden. Bitte einen Umsatzexport im Tab „Daten“ hochladen.';
      return;
    }
    const label = element('label', 'Zeitraum'); label.htmlFor = 'u_pick'; label.style = 'margin:0';
    const select = element('select', '', 'u_pick'); select.className = 'sel';
    select.setAttribute('aria-describedby', status.id);
    periods.forEach(p => {
      const option = element('option', `${format(p.s)} bis ${format(p.e)} · ${p.days} Tage`);
      option.value = p.key; select.append(option);
    });
    const buttons = presets.map(days => {
      const button = element('button', days + ' Tage'); button.type = 'button';
      const p = periods.find(item => item.days === days);
      button.disabled = !p; button.setAttribute('aria-pressed', 'false');
      if (p) button.addEventListener('click', () => load(p));
      else button.title = 'Passender Umsatzexport fehlt';
      return {button, days};
    });
    host.replaceChildren(label, select, ...buttons.map(x => x.button), status);
    let current = null, generation = 0;
    function controls(loading) {
      select.disabled = loading;
      host.setAttribute('aria-busy', String(loading));
      buttons.forEach(({button, days}) => {
        button.disabled = loading || !periods.some(p => p.days === days);
        const active = !!current && current.days === days;
        button.className = active ? 'pri' : '';
        button.setAttribute('aria-pressed', String(active));
      });
      if (current) select.value = current.key;
    }
    function availableNote() {
      const missing = presets.filter(days => !periods.some(p => p.days === days));
      return 'Jeweils vollständiger Export.' + (missing.length ? ' ' + missing.join(' / ') + ' Tage: Export fehlt.' : '');
    }
    async function load(p) {
      const request = ++generation;
      controls(true); select.value = p.key;
      status.setAttribute('role', 'status'); status.textContent = 'Zeitraum wird geladen …';
      try {
        let data = p.legacy;
        if (p.indexed) {
          try { data = await read('data/rev_' + p.s + '_' + p.e + '.php'); }
          catch (error) { if (!data) throw error; }
        }
        if (!validData(data, p)) throw new Error('Zeitraum passt nicht zum Export');
        if (request !== generation) return;
        render(data); current = p;
        status.textContent = availableNote();
      } catch (error) {
        if (request !== generation) return;
        status.setAttribute('role', 'alert');
        status.textContent = 'Dieser Export konnte nicht geladen werden. Bitte den passenden Umsatzexport im Tab „Daten“ erneut hochladen.'
          + (current ? ` Angezeigt bleibt ${format(current.s)} bis ${format(current.e)}.` : ' Es werden keine Umsatzwerte für diesen Zeitraum angezeigt.');
      } finally {
        if (request === generation) controls(false);
      }
    }
    select.addEventListener('change', () => {
      const p = byKey.get(select.value);
      if (p) return load(p);
    });
    await load(periods[0]);
    if (!current && legacy && validData(legacy)) {
      const initialError = status.textContent;
      await load(byKey.get(period(legacy.kpi.start, legacy.kpi.ende).key));
      if (current) {
        status.setAttribute('role', 'alert');
        status.textContent = initialError + ` Angezeigt wird ${format(current.s)} bis ${format(current.e)}.`;
      }
    }
  }
  root.SmartekventoryAmazonPeriods = Object.freeze({mount});
})(globalThis);
