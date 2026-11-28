(function () {
  'use strict';
  const pane = document.getElementById('p_shopify_dieballerei');
  if (!pane) return;
  const status = document.getElementById('shopify-status');
  const tiles = document.getElementById('shopify-tiles');
  const period = document.getElementById('shopify-period');
  const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
  let request = 0;
  async function refresh() {
    const id = ++request;
    status.textContent = 'Shopify-Daten werden geladen …';
    try {
      const res = await fetch('shopify-report.php?days=' + encodeURIComponent(period.value), { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Abruf fehlgeschlagen.');
      if (id !== request) return;
      tiles.replaceChildren();
      for (const [label, value] of [['Gesamtumsatz', money.format(data.total_sales)], ['Nettoumsatz', money.format(data.net_sales)], ['Bestellungen', new Intl.NumberFormat('de-DE').format(data.orders)]]) {
        const card = document.createElement('div'); card.className = 'tile';
        const strong = document.createElement('b'); strong.textContent = value;
        const text = document.createElement('span'); text.textContent = label;
        card.append(strong, text); tiles.append(card);
      }
      status.textContent = data.start + ' bis ' + data.end + ' · Shopify · Abruf ' + new Date(data.updated_at).toLocaleString('de-DE');
    } catch (e) {
      if (id === request) { tiles.replaceChildren(); status.textContent = e.message || 'Shopify-Daten konnten nicht geladen werden.'; }
    }
  }
  period.addEventListener('change', refresh);
  document.querySelector('button[data-t="shopify_dieballerei"]').addEventListener('click', refresh);
  if (location.hash === '#shopify_dieballerei') refresh();
})();

(function () {
  'use strict';
  const pane = document.getElementById('p_shopify_dieballerei');
  if (!pane) return;
  const root = document.createElement('div');
  root.innerHTML = '<h3>Bestellungen</h3><p class="note">Shopify stellt hier standardmäßig die Bestellungen der letzten 60 Tage bereit.</p><p class="note" id="shopify-orders-status" role="status"></p><div id="shopify-orders-list"></div><button class="sel" id="shopify-orders-more" type="button" hidden>Weitere Bestellungen laden</button><h3>Produkte und Varianten</h3><p class="note" id="shopify-products-status" role="status"></p><div id="shopify-products-list"></div><button class="sel" id="shopify-products-more" type="button" hidden>Weitere Produkte laden</button>';
  pane.append(root);
  const formatMoney = m => {
    if (!m || !Number.isFinite(Number(m.amount))) return '–';
    try { return new Intl.NumberFormat('de-DE', {style:'currency', currency:m.currencyCode}).format(Number(m.amount)); } catch (_) { return m.amount + ' ' + (m.currencyCode || ''); }
  };
  function cell(row, text) { const td=document.createElement('td'); td.textContent=text == null || text === '' ? '–' : String(text); row.append(td); }
  function table(headings) {
    const wrap=document.createElement('div'); wrap.style.overflowX='auto';
    const table=document.createElement('table'); table.style.width='100%';
    const head=document.createElement('thead'), row=document.createElement('tr');
    for (const name of headings) { const th=document.createElement('th'); th.textContent=name; row.append(th); }
    head.append(row); table.append(head); const body=document.createElement('tbody'); table.append(body); wrap.append(table); return {wrap,body};
  }
  for (const kind of ['orders','products']) {
    const status=document.getElementById('shopify-'+kind+'-status');
    const list=document.getElementById('shopify-'+kind+'-list');
    const more=document.getElementById('shopify-'+kind+'-more');
    const t=table(kind === 'orders' ? ['Bestellung','Datum','Positionen','Zahlung','Versandstatus','Gesamtbetrag'] : ['Produkt','Variante','SKU','Preis','Bestand','Status']);
    list.append(t.wrap); let cursor=null, loading=false, started=false, count=0;
    async function load() {
      if (loading) return; loading=true; more.hidden=true; status.textContent='Daten werden geladen …';
      try {
        const url='shopify-records.php?kind='+kind+(cursor ? '&after='+encodeURIComponent(cursor) : '');
        const response=await fetch(url,{cache:'no-store'}); const data=await response.json();
        if (!response.ok) throw new Error(data.error || 'Abruf fehlgeschlagen.');
        if (!Array.isArray(data.nodes) || !data.pageInfo) throw new Error('Ungültige Shopify-Antwort.');
        for (const item of data.nodes) {
          const row=document.createElement('tr');
          if (kind === 'orders') {
            cell(row,item.name); cell(row,new Date(item.createdAt).toLocaleString('de-DE'));
            const lines=(item.lineItems?.nodes || []).map(x => x.quantity+' × '+x.title+(x.sku ? ' ('+x.sku+')' : ''));
            if (item.lineItems?.pageInfo?.hasNextPage) lines.push('Weitere Positionen in Shopify');
            cell(row,lines.join(' · ')); cell(row,item.displayFinancialStatus); cell(row,item.displayFulfillmentStatus); cell(row,formatMoney(item.currentTotalPriceSet?.shopMoney));
          } else {
            cell(row,item.product?.title); cell(row,item.title === 'Default Title' ? 'Standard' : item.title); cell(row,item.sku);
            cell(row,formatMoney({amount:item.price,currencyCode:'EUR'})); cell(row,item.inventoryQuantity); cell(row,item.product?.status);
          }
          t.body.append(row); count++;
        }
        cursor=data.pageInfo.endCursor; more.hidden=!data.pageInfo.hasNextPage || !cursor;
        status.textContent=count ? count+' Einträge geladen · Stand '+new Date().toLocaleString('de-DE') : 'Keine Einträge gefunden.';
      } catch (e) { status.textContent=e.message || 'Daten konnten nicht geladen werden.'; more.hidden=false; more.textContent='Erneut versuchen'; }
      loading=false;
    }
    more.addEventListener('click',load);
    function start() { if (!started) { started=true; load(); } }
    document.querySelector('button[data-t="shopify_dieballerei"]').addEventListener('click',start);
    if (location.hash === '#shopify_dieballerei') start();
  }
})();
