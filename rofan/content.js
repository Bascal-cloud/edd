(() => {
  const REMOTE = 'https://raw.githubusercontent.com/Bascal-cloud/edd/main/rofan/works.json';
  let DATA = window.RF_DATA || { works: [] };
  fetch(REMOTE, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.works) { DATA = j; run(true); } }).catch(() => {});

  const current = () => {
    const ids = location.pathname.match(/[a-f0-9]{24}/g) || [];
    return DATA.works.find(w => w.ids.some(id => ids.includes(id)));
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function wrap(root, terms) {
    const keys = Object.keys(terms).sort((a, b) => b.length - a.length);
    if (!keys.length) return;
    const re = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('.rf-tip, pre, code, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const seen = new Set([...root.querySelectorAll('.rf-tip')].map(t => t.firstChild && t.firstChild.nodeValue));
    nodes.forEach(n => {
      const t = n.nodeValue; re.lastIndex = 0; if (!re.test(t)) return; re.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = re.exec(t))) {
        if (seen.has(m[0])) continue;
        seen.add(m[0]);
        frag.append(t.slice(last, m.index));
        const s = document.createElement('span'); s.className = 'rf-tip'; s.textContent = m[0];
        const c = document.createElement('span'); c.className = 'rf-card';
        c.innerHTML = '<b>' + esc(m[0]) + '</b>' + esc(terms[m[0]]).replace(/\n/g, '<br>');
        s.append(c);
        s.addEventListener('click', e => { e.stopPropagation(); s.classList.toggle('on'); });
        frag.append(s); last = re.lastIndex;
      }
      frag.append(t.slice(last)); n.replaceWith(frag);
    });
  }

  function run(force) {
    const w = current();
    document.documentElement.classList.toggle('rf-on', !!w);
    if (!w) return;
    document.querySelectorAll('[data-message-group-id] .wrtn-markdown').forEach(el => {
      const key = el.textContent.length + '';
      if (!force && el.dataset.rfDone === key) return;
      wrap(el, w.terms || {}); el.dataset.rfDone = el.textContent.length + '';
    });
    document.querySelectorAll('[data-message-group-id] .mb-2 > span.truncate').forEach(nameEl => {
      if (nameEl.dataset.rfProfile) return;
      const name = nameEl.textContent.trim();
      const info = (w.profiles || {})[name] || (w.terms || {})[name];
      if (!info) return;
      const group = nameEl.closest('[data-message-group-id]');
      const img = group && group.querySelector('[class*="rounded-full"] img');
      const card = document.createElement('span');
      card.className = 'rf-pcard';
      card.innerHTML = (img ? '<img src="' + esc(img.currentSrc || img.src) + '">' : '') +
        '<span class="rf-pbody"><b>' + esc(name) + '</b>' + esc(info).replace(/\n/g, '<br>') + '</span>';
      nameEl.classList.add('rf-pname');
      nameEl.append(card);
      nameEl.addEventListener('click', e => { e.stopPropagation(); nameEl.classList.toggle('on'); });
      nameEl.dataset.rfProfile = '1';
    });
    document.querySelectorAll('[data-message-group-id] pre code').forEach(code => {
      if (code.dataset.rfKeys) return;
      code.innerHTML = code.textContent.split('\n').map(line => {
        const m = line.match(/^(\s*)([^\s:：—|｜]{1,8})(\s*[:：—|｜]\s*)(.*)$/);
        return m ? esc(m[1]) + '<span class="rf-k">' + esc(m[2]) + '</span>' + esc(m[3] + m[4]) : esc(line);
      }).join('\n');
      code.dataset.rfKeys = '1';
    });
  }

  let timer;
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(() => run(false), 1200); })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  run(false);
})();
