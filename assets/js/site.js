/* megatih.github.io: theme, search, saved posts, resume, reading comfort.
   Everything a reader saves stays in their own browser. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  var load = function (k, d) { try { var v = JSON.parse(localStorage.getItem('megatih:' + k)); return v === null ? d : v; } catch (e) { return d; } };
  var store = function (k, v) { try { localStorage.setItem('megatih:' + k, JSON.stringify(v)); } catch (e) {} };
  var say = function (t) { var s = $('#say'); s.textContent = ''; setTimeout(function () { s.textContent = t; }, 30); };
  var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var wide = matchMedia('(min-width: 1240px)');
  var post = $('.post');
  var home = $('#palette').dataset.home;

  /* ---- settings: colours and reading comfort ---- */
  var settings = load('settings', {});
  function applySettings() {
    root.dataset.theme = settings.theme || 'light';
    ['font', 'lead', 'width'].forEach(function (k) { if (settings[k]) root.dataset[k] = settings[k]; else delete root.dataset[k]; });
    if (settings.size) root.style.setProperty('--read-size', settings.size + 'px'); else root.style.removeProperty('--read-size');
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    var now = { theme: root.dataset.theme, font: settings.font || 'sans', lead: settings.lead || 'roomy', width: settings.width || 'narrow' };
    $$('[data-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(now[b.dataset.set] === b.dataset.val)); });
    var out = $('#size-out'); if (out) out.textContent = readSize() + 'px';
    if (settings.font && settings.font !== 'sans') readingFonts();
    commentsTheme();
  }
  function readSize() { return Math.round(parseFloat(getComputedStyle(root).getPropertyValue('--read-size'))) || 19; }
  function readingFonts() {
    if ($('#reading-fonts')) return;
    var l = el('link'); l.id = 'reading-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Source+Serif+4:ital,wght@0,400;0,700;1,400&display=swap';
    document.head.append(l);
  }
  function set(k, v) { settings[k] = v; store('settings', settings); applySettings(); }

  /* ---- saved posts ---- */
  var saved = load('saved', []);
  function paintSaved() {
    $$('[data-save]').forEach(function (b) {
      var on = saved.indexOf(b.dataset.save) > -1, label = $('[data-save-label]', b);
      b.setAttribute('aria-pressed', String(on));
      if (label) label.textContent = on ? 'saved' : 'save';
      else b.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save for later: ') + b.dataset.title);
    });
    $$('[data-saved-count]').forEach(function (n) { n.hidden = !saved.length; n.textContent = saved.length; });
  }
  function toggleSave(b) {
    var id = b.dataset.save, at = saved.indexOf(id);
    if (at > -1) saved.splice(at, 1); else saved.unshift(id);
    store('saved', saved); paintSaved();
    b.classList.remove('pop'); void b.offsetWidth; if (at < 0) b.classList.add('pop');
    say(at > -1 ? 'Removed from saved posts' : 'Saved for later');
    if ($('#saved')) savedPage();
  }

  /* ---- reading progress, kept per post ---- */
  var progress = load('progress', {});
  function left(id, min) { return Math.max(1, Math.ceil(min * (1 - progress[id].p))); }
  function latest(ids) {
    return Object.keys(progress).filter(function (id) { var x = progress[id]; return !x.done && !x.hide && x.p > .04 && ids.indexOf(id) > -1; })
      .sort(function (a, b) { return progress[b].t - progress[a].t; })[0];
  }

  /* ---- search index ---- */
  var index = null;
  function getIndex() { return index || (index = fetch($('#palette').dataset.index).then(function (r) { if (!r.ok) throw r; return r.json(); }).catch(function () { index = null; return []; })); }
  function pic(r) { var s = el('span', 'pic world-' + r.w); if (r.i) { var i = el('img'); i.src = r.i; i.alt = ''; i.loading = 'lazy'; s.append(i); } else s.textContent = r.y || r.t.charAt(0); return s; }

  /* ---- palette ---- */
  var dlg = $('#palette'), q = $('#q'), hits = $('#hits'), at = 0, shown = [], seq = 0;
  function commands() {
    var dark = root.dataset.theme === 'dark';
    var c = [{ t: dark ? 'switch to light mode' : 'switch to dark mode', k: 'setting', w: 'lavender', y: dark ? '☼' : '☾', s: 'theme colour dark light night', run: function () { set('theme', dark ? 'light' : 'dark'); } }];
    if (post) c.unshift({ t: 'reading comfort', k: 'setting', w: 'lavender', y: 'Aa', s: 'font text size', run: function () { openSheet('comfort'); } });
    c.push({ t: 'saved posts', k: 'library', w: 'lavender', y: String(saved.length), s: 'bookmarks', u: home + 'saved/' });
    c.push({ t: 'surprise me', k: 'random post', w: 'peach', y: '?', s: 'random', run: function () { getIndex().then(function (all) { var p = all.filter(function (x) { return x.id && !(post && x.id === post.dataset.url); }); if (p.length) location.href = p[Math.floor(Math.random() * p.length)].u; }); } });
    return c;
  }
  function search(text, all) {
    var words = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      var posts = all.filter(function (r) { return r.id; }), things = all.filter(function (r) { return /game|scene/.test(r.k); });
      return posts.slice(0, 4).concat(things, commands());
    }
    return all.concat(commands()).map(function (r) {
      var title = r.t.toLowerCase(), near = [r.full, r.k, r.g, r.s].join(' ').toLowerCase(), body = (r.b || '').toLowerCase(), score = 0;
      var ok = words.every(function (w) {
        if (title.indexOf(w) === 0 || title.indexOf(' ' + w) > -1) score += 10; else if (title.indexOf(w) > -1) score += 6;
        else if (near.indexOf(w) > -1) score += 4; else if (body.indexOf(w) > -1) score += 1; else return false;
        return true;
      });
      var note = '';
      if (ok && score <= words.length) { var i = body.indexOf(words[0]); note = '…' + r.b.slice(Math.max(0, i - 24), i + 60).trim() + '…'; }
      return { r: r, ok: ok, score: score, note: note };
    }).filter(function (x) { return x.ok; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 9)
      .map(function (x) { return Object.assign({}, x.r, { note: x.note }); });
  }
  function paint() {
    var mine = ++seq;
    getIndex().then(function (all) {
      if (mine !== seq) return;
      shown = search(q.value, all); at = 0; hits.textContent = '';
      shown.forEach(function (r, i) {
        var li = el('li'), a = el('a'), name = el('span', 'hit', r.t);
        li.id = 'hit-' + i; li.setAttribute('role', 'option');
        a.href = r.u || '#'; a.tabIndex = -1;
        if (r.note) name.append(el('small', '', r.note));
        a.append(pic(r), name, el('span', 'kind', r.k)); li.append(a); hits.append(li);
        a.addEventListener('click', function (e) { if (r.run) { e.preventDefault(); choose(i); } else dlg.close(); });
        li.addEventListener('mousemove', function () { if (at !== i) mark(i, true); });
      });
      $('.none', dlg).hidden = shown.length > 0;
      mark(0);
    });
  }
  function mark(i, quiet) {
    at = i;
    $$('li', hits).forEach(function (li, n) { li.setAttribute('aria-selected', String(n === i)); });
    var li = hits.children[i];
    if (li) { q.setAttribute('aria-activedescendant', li.id); if (!quiet) li.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
  }
  function choose(i) { var r = shown[i]; if (!r) return; dlg.close(); if (r.run) r.run(); else location.href = r.u; }
  function openSearch() { closeSheet(); if (dlg.open) return; q.value = ''; paint(); dlg.showModal(); q.focus(); }
  q.addEventListener('input', paint);
  q.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) mark((at + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length); }
    if (e.key === 'Enter') { e.preventDefault(); choose(at); }
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $$('.chips button').forEach(function (b) { b.addEventListener('click', function () { q.value = b.textContent; paint(); }); });
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) $$('.wide-search kbd').forEach(function (k) { k.textContent = 'Ctrl K'; });

  /* ---- contents and comfort: side panels on wide screens, sheets on small ones ---- */
  var sheetFrom = null;
  function expanded(id, on) { $$('[aria-controls=' + id + ']').forEach(function (b) { b.setAttribute('aria-expanded', String(on)); }); }
  function openSheet(id) {
    var s = $('#' + id); if (!s) return;
    var was = s.classList.contains('open');
    if (id === 'comfort') readingFonts();
    if (wide.matches) {
      if (id !== 'comfort') return;
      s.classList.toggle('open', !was); expanded(id, !was); settings.kit = !was; store('settings', settings);
      return;
    }
    closeSheet(); if (was) return;
    sheetFrom = document.activeElement;
    s.classList.add('open'); root.classList.add('sheet-open'); expanded(id, true); s.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!root.classList.contains('sheet-open')) return;
    root.classList.remove('sheet-open');
    ['toc', 'comfort'].forEach(function (id) { var s = $('#' + id); if (s) { s.classList.remove('open'); expanded(id, false); } });
    if (sheetFrom) sheetFrom.focus({ preventScroll: true }); sheetFrom = null;
  }
  function placeComfort() {
    if (!post) return;
    root.classList.remove('sheet-open');
    var on = wide.matches && settings.kit !== false;
    $('#comfort').classList.toggle('open', on); expanded('comfort', on);
    $('#toc').classList.remove('open'); expanded('toc', false);
    if (on) readingFonts();
  }
  wide.addEventListener('change', placeComfort);
  function focusMode(on) {
    if (on) root.dataset.focus = ''; else delete root.dataset.focus;
    var b = $('[data-do=focus]'); if (b) { b.textContent = on ? 'leave focus mode' : 'focus mode'; b.setAttribute('aria-pressed', String(on)); }
    closeSheet(); scrollTo(0, on ? 0 : scrollY); onScroll();
  }

  function share() {
    var url = location.origin + location.pathname;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    copy(url).then(function (ok) {
      $$('[data-share-label]').forEach(function (n) { var old = n.dataset.old || (n.dataset.old = n.textContent); n.textContent = ok ? 'link copied' : 'copy failed'; setTimeout(function () { n.textContent = old; }, 1600); });
      say(ok ? 'Link copied' : 'The link could not be copied');
    });
  }
  function copy(text) { return navigator.clipboard ? navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; }) : Promise.resolve(false); }

  /* ---- one place for clicks and keys ---- */
  var acts = {
    search: openSearch, 'close-search': function () { dlg.close(); }, share: share,
    comfort: function () { openSheet('comfort'); }, contents: function () { openSheet('toc'); }, 'close-sheet': closeSheet,
    theme: function () { set('theme', root.dataset.theme === 'dark' ? 'light' : 'dark'); say(root.dataset.theme === 'dark' ? 'Dark mode' : 'Light mode'); },
    focus: function () { focusMode(!('focus' in root.dataset)); },
    'hide-resume': function () { var r = $('#resume'); if (progress[r.dataset.id]) { progress[r.dataset.id].hide = true; store('progress', progress); } r.hidden = true; }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do],[data-save],[data-set],[data-size],[data-filter]');
    if (b) {
      if (b.dataset.do) acts[b.dataset.do]();
      else if (b.dataset.save) toggleSave(b);
      else if (b.dataset.set) set(b.dataset.set, b.dataset.val);
      else if (b.dataset.size) set('size', Math.min(28, Math.max(15, readSize() + Number(b.dataset.size))));
      else filter(b.dataset.filter);
      return;
    }
    var a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (a.closest('#toc')) closeSheet();
    grow(a);
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (dlg.open) dlg.close(); else openSearch(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !dlg.open) { e.preventDefault(); openSearch(); }
    else if (e.key === 'Escape' && !dlg.open) { if (root.classList.contains('sheet-open')) closeSheet(); else if ('focus' in root.dataset) focusMode(false); }
  });

  /* The card you click becomes the post's cover (see pagereveal in head.html for the way back). */
  function grow(a) {
    if (calm.matches) return;
    var card = a.closest('[data-card]'); if (!card) return;
    var from = card;
    if (card.classList.contains('row')) { var p = $('.preview-art'); from = p && p.offsetWidth && card.classList.contains('on') ? p : $('.row-thumb', card); if (!from || !from.offsetWidth) return; }
    var hero = $('.post-hero'); if (hero) hero.style.viewTransitionName = 'none';
    from.style.viewTransitionName = 'post-hero';
    addEventListener('pageshow', function (e) { if (e.persisted) { from.style.viewTransitionName = ''; if (hero) hero.style.viewTransitionName = ''; } }, { once: true });
  }

  /* ---- home ---- */
  var rows = $$('.row');
  function show(row) {
    if (!row || row.classList.contains('on')) return;
    rows.forEach(function (r) { r.classList.toggle('on', r === row); });
    var art = $('.preview-art');
    art.className = 'preview-art ' + row.className.match(/world-\S+/)[0];
    art.replaceChildren($('template', row).content.cloneNode(true));
    $('.preview > p').textContent = $('[data-blurb]', row).textContent;
  }
  rows.forEach(function (r) { r.addEventListener('mouseenter', function () { show(r); }); r.addEventListener('focusin', function () { show(r); }); });
  function filter(id) {
    $$('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === id)); });
    var seen = rows.filter(function (r) { r.hidden = id !== 'all' && r.dataset.section !== id; return !r.hidden; });
    show(seen[0]); say(seen.length + (seen.length === 1 ? ' post' : ' posts'));
  }
  if (rows.length) {
    rows.forEach(function (r) {
      var x = progress[r.dataset.url]; if (!x) return;
      $('[data-status]', r).textContent = x.done ? ', finished' : x.p > .04 ? ', ' + left(r.dataset.url, +r.dataset.min) + ' min left' : '';
    });
    var id = latest(rows.map(function (r) { return r.dataset.url; }));
    if (id) {
      var row = rows.filter(function (r) { return r.dataset.url === id; })[0], box = $('#resume'), a = $('p a', box), im = $('.row-thumb img', row), pict;
      box.dataset.id = id; a.href = $('a', row).href + '#resume'; a.textContent = $('.row-title', row).textContent;
      if (im) { pict = el('img'); pict.alt = ''; pict.width = 96; pict.height = 60; pict.src = im.src; box.prepend(pict); }
      $('.resume-bar div div', box).style.width = Math.round(progress[id].p * 100) + '%';
      $('.resume-bar > span', box).textContent = left(id, +row.dataset.min) + ' min left';
      box.hidden = false;
    }
  }

  /* ---- saved page ---- */
  function savedPage() {
    getIndex().then(function (all) {
      var by = {}; all.forEach(function (r) { if (r.id) by[r.id] = r; });
      var list = $('.saved-list'), card = $('#saved-resume'), id = latest(Object.keys(by));
      list.textContent = ''; card.textContent = '';
      if (id) {
        var r = by[id], a = el('a', 'saved-card world-' + r.w), s = el('span'), line = el('span'), bar = el('i'), fill = el('b'), im = el('img');
        a.href = r.u + '#resume'; im.alt = ''; im.src = r.p || r.i; fill.style.width = Math.round(progress[id].p * 100) + '%';
        line.append(el('span', '', 'pick up where you left off'), el('span', '', left(id, r.m) + ' min left'));
        bar.append(fill); s.append(line, el('strong', '', r.t), bar); if (r.i) a.append(im); a.append(s); card.append(a);
      }
      var mine = saved.filter(function (x) { return by[x]; });
      mine.forEach(function (x) {
        var r = by[x], li = el('li', 'mini'), a = el('a'), b = el('button', 'tap');
        a.href = r.u; a.append(el('strong', '', r.t), el('span', '', r.d + ', ' + r.m + ' min read'));
        b.type = 'button'; b.dataset.save = x; b.dataset.title = r.t; b.innerHTML = $('.tabs .i-save').outerHTML;
        li.append(pic(r), a, b); list.append(li);
      });
      $('.saved-none').hidden = mine.length > 0;
      paintSaved();
    });
  }

  /* ---- post ---- */
  var prose = $('#prose'), bar = $('.bar'), heads = [], links = [], ticking = false, lastSave = 0;
  function position() { var b = prose.getBoundingClientRect(), span = b.height - innerHeight * .6; return span > 0 ? Math.min(1, Math.max(0, (innerHeight * .4 - b.top) / span)) : 1; }
  function onScroll() {
    if (!post) return;
    ticking = false;
    var p = position(), on = -1;
    bar.setAttribute('aria-valuenow', Math.round(p * 100)); bar.firstElementChild.style.transform = 'scaleX(' + p + ')';
    heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < 180) on = i; });
    if (on < 0) on = 0;
    links.forEach(function (l, i) { l.classList.toggle('on', i === on); if (i === on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    if (scrollY > 200 && Date.now() - lastSave > 500) keep(p);
  }
  function keep(p) {
    lastSave = Date.now();
    var x = progress[post.dataset.url] || {};
    progress[post.dataset.url] = { p: p, t: Date.now(), done: x.done || p > .97 };
    store('progress', progress);
  }
  if (post) {
    // Codes and captions: a name, a copy button and, for headings, a capital "I".
    $$('pre', prose).forEach(function (pre) {
      var box = pre.closest('div.highlighter-rouge');
      if (!box) { box = el('div', 'codebox'); pre.replaceWith(box); box.append(pre); }
      var lang = (box.className.match(/language-(\S+)/) || [])[1] || 'text', head = el('div', 'code-head'), b = el('button', 'tap', 'copy');
      b.type = 'button'; b.setAttribute('aria-label', 'Copy this code');
      b.addEventListener('click', function () { copy(pre.innerText.replace(/\n$/, '')).then(function (ok) { b.textContent = ok ? 'copied' : 'copy failed'; b.classList.toggle('did', ok); say(ok ? 'Copied' : 'Copy failed'); setTimeout(function () { b.textContent = 'copy'; b.classList.remove('did'); }, 1600); }); });
      head.append(el('span', '', lang === 'plaintext' ? 'text' : lang), b); box.prepend(head);
      pre.tabIndex = 0;
    });
    $$('h2', prose).forEach(function (h) {
      var w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n, all = [];
      while ((n = w.nextNode())) if (/\bI\b/.test(n.data)) all.push(n);
      all.forEach(function (n) { n.replaceWith.apply(n, n.data.split(/(\bI\b)/).map(function (t) { return t === 'I' ? el('span', 'keep-case', 'I') : t; })); });
    });
    var toc = $('#toc'), list = $('ol', toc);
    heads = $$('h2[id]', prose); if (heads.length < 2) heads = $$('h2[id], h3[id]', prose);
    heads.forEach(function (h) { var li = el('li'), a = el('a'), words = el('span'); words.innerHTML = h.innerHTML; $$('a', words).forEach(function (x) { x.replaceWith(x.textContent); }); a.append(words); a.href = '#' + encodeURIComponent(h.id); li.append(a); list.append(li); links.push(a); });
    if (heads.length) toc.classList.add('has');
    else $$('[data-do=contents]').forEach(function (b) { b.disabled = true; });
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('pagehide', function () { if (scrollY > 200) keep(position()); });
    if (location.hash === '#resume') {
      var to = progress[post.dataset.url];
      history.replaceState(null, '', location.pathname);
      if (to) {
        var go = function () { var b = prose.getBoundingClientRect(); scrollTo({ top: b.top + scrollY + to.p * (b.height - innerHeight * .6) - innerHeight * .4, behavior: 'instant' }); };
        var keepP = to.p; to = { p: keepP }; go(); addEventListener('load', go, { once: true });
      }
    }
    comments();
  }

  /* ---- comments, loaded only when a reader gets near them ---- */
  function giscusTheme() { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function comments() {
    var box = $('.giscus'); if (!box) return;
    var start = function () {
      var s = el('script'), d = box.dataset;
      s.src = 'https://giscus.app/client.js'; s.async = true; s.crossOrigin = 'anonymous';
      var o = { repo: d.repo, 'repo-id': d.repoId, category: d.category, 'category-id': d.categoryId, mapping: d.mapping, 'reactions-enabled': '1', 'emit-metadata': '0', 'input-position': 'top', theme: giscusTheme(), lang: 'en' };
      Object.keys(o).forEach(function (k) { s.setAttribute('data-' + k, o[k]); });
      box.after(s);
    };
    if (!('IntersectionObserver' in window)) return start();
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); } }, { rootMargin: '800px' });
    io.observe(box);
  }
  function commentsTheme() { var f = $('iframe.giscus-frame'); if (f) f.contentWindow.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, 'https://giscus.app'); }

  applySettings(); paintSaved(); placeComfort(); if ($('#saved')) savedPage(); onScroll();
  // Another tab changed something.
  addEventListener('storage', function (e) {
    if (e.key === 'megatih:settings') { settings = load('settings', {}); applySettings(); }
    if (e.key === 'megatih:saved') { saved = load('saved', []); paintSaved(); if ($('#saved')) savedPage(); }
  });
})();
