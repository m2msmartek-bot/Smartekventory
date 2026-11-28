'use strict';
(() => {
  const pane = document.getElementById('p_ebay_artikelverwaltung');
  const frame = document.getElementById('ebay-articles-frame');
  if (!pane || !frame) return;
  const load = () => { if (!pane.hidden && !frame.hasAttribute('src')) frame.src = frame.dataset.src; };
  new MutationObserver(load).observe(pane, {attributes:true, attributeFilter:['hidden']});
  load();
})();
