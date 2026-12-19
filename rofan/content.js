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

    // 장면 전환 장식선
    const SCENE = /^(그리고,?\s*)?(시간이 흘렀다|며칠(이)?\s*(뒤|후|가 지났다)|다음 날|이튿날|그날 밤|한참 뒤|몇\s*(시간|날|주|달|해|년)\s*(뒤|후|이 지났다)|\d+\s*(년|달|개월|주|일)\s*(뒤|후))/;
    document.querySelectorAll('[data-message-group-id] .wrtn-markdown p').forEach(p => {
      if (p.dataset.rfScene) return;
      const t = p.textContent.trim();
      if (SCENE.test(t) || /^(\*\s*){3}$|^(-\s*){3}$|^[◆◇❖✦]{1,3}$/.test(t)) p.classList.add('rf-scene');
      p.dataset.rfScene = '1';
    });
    document.querySelectorAll('[data-message-group-id] .wrtn-markdown hr').forEach(hr => hr.classList.add('rf-hr'));

    // 호감도 게이지
    const gauge = (el, txt) => {
      if (el.querySelector('.rf-gauge')) return;
      let v = null, m;
      if ((m = txt.match(/(\d{1,3})\s*(%|％|\/\s*100|점)/))) v = +m[1];
      else if ((m = txt.match(/(호감도?|애정도?|신뢰도?|마음|싱크)\s*[:：]?\s*(\d{1,3}(\.\d)?)/))) v = +m[2];
      else if ((m = txt.match(/([◆♥❤■●★]+)([◇♡□○☆]+)/))) v = Math.round(m[1].length / (m[1].length + m[2].length) * 100);
      if (v === null || v > 100) return;
      const g = document.createElement('span'); g.className = 'rf-gauge';
      g.innerHTML = '<i style="width:' + v + '%"></i>';
      el.append(g);
    };
    document.querySelectorAll('.mb-5 > [class*="rounded-xl"][class*="border"] [class*="w-16"]').forEach(label => {
      const row = label.parentElement; const val = label.nextElementSibling;
      if (!val || !/(관계|호감|애정|마음|신뢰|싱크)/.test(label.textContent)) return;
      gauge(val, val.textContent);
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
