(() => {
  const id = () => (location.pathname.match(/\/characters\/([a-f0-9]+)/) || [])[1];
  const data = () => (window.RF_TERMS || {})[id()];
  const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function wrap(root, d) {
    const keys = Object.keys(d.terms).sort((a, b) => b.length - a.length);
    if (!keys.length) return;
    const re = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('.rf-tip, pre, code, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const t = n.nodeValue; re.lastIndex = 0; if (!re.test(t)) return; re.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = re.exec(t))) {
        frag.append(t.slice(last, m.index));
        const s = document.createElement('span'); s.className = 'rf-tip';
        s.textContent = m[0];
        const c = document.createElement('span'); c.className = 'rf-card';
        c.innerHTML = '<b>' + esc(m[0]) + '</b>' + esc(d.terms[m[0]]).replace(/\n/g, '<br>');
        s.append(c); s.addEventListener('click', e => { e.stopPropagation(); s.classList.toggle('on'); });
        frag.append(s); last = re.lastIndex;
      }
      frag.append(t.slice(last)); n.replaceWith(frag);
    });
  }
  function run() {
    const d = data();
    document.documentElement.classList.toggle('rf-on', !!d);
    if (!d) return;
    document.querySelectorAll('[data-message-group-id] .wrtn-markdown').forEach(el => {
      if (el.dataset.rfDone === el.textContent.length + '') return;
      wrap(el, d); el.dataset.rfDone = el.textContent.length + '';
    });
  }
  let timer; new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(run, 300); })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
})();
