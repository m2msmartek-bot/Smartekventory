(function () {
  'use strict';
  const outer = document.querySelector('#p_belege_rechnungen iframe');
  if (!outer) return;

  function fitFrame(frame, nestedSelector) {
    let cleanup = function () {};
    frame.addEventListener('load', attach);
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete') attach();

    function attach() {
      cleanup();
      let doc;
      try { doc = frame.contentDocument; if (!doc || !doc.body || !doc.location.href.startsWith(location.origin + '/')) return; }
      catch (_) { return; }
      const style = doc.createElement('style');
      style.textContent = 'html,body{height:auto;min-height:0}.shell,.side{min-height:0}';
      doc.head.appendChild(style);
      frame.style.minHeight = '0';
      frame.style.display = 'block';
      frame.setAttribute('scrolling', 'no');
      let raf = 0;
      const known = new WeakSet();
      function update() {
        raf = 0;
        if (!frame.isConnected || !frame.getClientRects().length) return;
        if (nestedSelector) doc.querySelectorAll(nestedSelector).forEach(function (child) {
          if (!known.has(child)) { known.add(child); fitFrame(child, null); }
        });
        const height = Math.ceil(Math.max(doc.body.getBoundingClientRect().height, doc.body.scrollHeight)) + 4;
        if (height && frame.style.height !== height + 'px') frame.style.height = height + 'px';
      }
      function schedule() { if (!raf) raf = requestAnimationFrame(update); }
      const resize = new ResizeObserver(schedule);
      resize.observe(doc.body);
      const mutations = new MutationObserver(schedule);
      mutations.observe(doc.body, {childList: true, subtree: true, attributes: true, characterData: true});
      window.addEventListener('resize', schedule);
      doc.addEventListener('load', schedule, true);
      cleanup = function () {
        resize.disconnect(); mutations.disconnect(); window.removeEventListener('resize', schedule);
        doc.removeEventListener('load', schedule, true); if (raf) cancelAnimationFrame(raf); style.remove();
      };
      schedule();
    }
  }
  fitFrame(outer, 'iframe.stationery-frame');
})();
