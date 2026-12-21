// The portfolio: a masonry grid, filters, and a picture viewer with zoom, swipe and a slideshow.
(function () {
  'use strict';
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  var grid = $('#pf-grid'), lb = $('#lb');
  if (!grid || !lb) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var hover = matchMedia('(hover: hover) and (pointer: fine)');
  var items = $$('.pf-item', grid);

  /* ---------- masonry: each tile spans as many 4px rows as its picture needs ---------- */
  var ROW = 4;
  function gap() { return parseFloat(getComputedStyle(items[0]).paddingBottom) || 0; }
  function fit(li) {
    var img = $('img', li);
    if (!img.naturalWidth) return;
    var h = li.clientWidth * img.naturalHeight / img.naturalWidth;
    li.style.setProperty('--span', Math.ceil((h + gap()) / ROW));
  }
  function fitAll() { items.forEach(fit); }
  items.forEach(function (li) {
    var img = $('img', li);
    var done = function () { fit(li); img.classList.add('in'); };
    if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });
    img.addEventListener('error', function () { img.classList.add('in'); }, { once: true });
  });
  var lastW = 0;
  new ResizeObserver(function () { if (grid.clientWidth !== lastW) { lastW = grid.clientWidth; fitAll(); } }).observe(grid);

  /* ---------- tiles rise in as they scroll into view ---------- */
  if ('IntersectionObserver' in window && !calm.matches) {
    var seen = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = (n++ * 60) + 'ms';
        e.target.classList.remove('hide');
        seen.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (li) { li.classList.add('hide'); seen.observe(li); });
  }

  /* ---------- tilt and glare that follow the pointer ---------- */
  items.forEach(function (li) {
    var a = $('a', li);
    a.addEventListener('pointermove', function (e) {
      if (!hover.matches || calm.matches) return;
      var b = a.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      a.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
      a.style.setProperty('--rx', ((.5 - y) * 10).toFixed(2) + 'deg');
      a.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      a.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    a.addEventListener('pointerleave', function () { ['--rx', '--ry'].forEach(function (p) { a.style.removeProperty(p); }); });
  });

  /* ---------- filters ---------- */
  var filter = 'all';
  function shown() { return items.filter(function (li) { return !li.classList.contains('out'); }); }
  function transition(fn) {
    if (document.startViewTransition && !calm.matches) {
      items.forEach(function (li) { li.style.viewTransitionName = 'pf' + items.indexOf(li); });
      var t = vt(fn);
      t.finished.finally(function () { items.forEach(function (li) { li.style.viewTransitionName = ''; }); });
    } else fn();
  }
  function setFilter(f, quiet) {
    filter = f;
    $$('[data-pf-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pfFilter === f)); });
    var apply = function () {
      items.forEach(function (li) { li.classList.toggle('out', f !== 'all' && li.dataset.cat !== f); li.classList.remove('hide'); });
      fitAll();
    };
    if (quiet) apply(); else transition(apply);
    try { history.replaceState(history.state, '', f === 'all' ? location.pathname : '#' + f); } catch (e) {}
  }
  $$('[data-pf-filter]').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.pfFilter !== filter) setFilter(b.dataset.pfFilter); }); });

  /* ---------- the viewer ---------- */
  var img = $('.lb-img', lb), glow = $('.lb-glow', lb), stage = $('.lb-stage', lb), strip = $('.lb-strip', lb);
  var list = [], at = 0, pushed = false, closing = false, ignorePop = false, timer = null, SLIDE = 5000;
  function vt(fn) { var t = document.startViewTransition(fn); t.ready.catch(function () {}); return t; }

  function data(li) { var a = $('a', li); return Object.assign({ thumb: $('img', li).currentSrc || $('img', li).src, world: getComputedStyle(li).getPropertyValue('--world') }, a.dataset, { id: a.id }); }

  function buildStrip() {
    strip.textContent = '';
    list.forEach(function (d, i) {
      var li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('img');
      b.type = 'button'; b.setAttribute('aria-label', d.title); t.src = d.thumb; t.alt = ''; t.loading = 'lazy';
      b.append(t); li.append(b); strip.append(li);
      b.addEventListener('click', function () { show(i, i > at ? 1 : -1); stopPlay(); });
    });
  }

  function show(i, dir) {
    at = (i + list.length) % list.length;
    lb.scrollTop = lb.scrollLeft = 0;
    var d = list[at];
    resetZoom();
    img.classList.remove('enter-next', 'enter-prev');
    img.src = d.full; img.alt = $('img', items[d.index]).alt;
    glow.src = d.thumb;
    if (dir && !calm.matches) { void img.offsetWidth; img.classList.add(dir > 0 ? 'enter-next' : 'enter-prev'); }
    $('.lb-count', lb).textContent = (at + 1) + ' / ' + list.length;
    lb.style.setProperty('--world', d.world);
    $('.lb-label', lb).textContent = d.label + (d.tool ? ' · ' + d.tool : '');
    $('.lb-title', lb).textContent = d.title;
    var cap = $('.lb-caption', lb); cap.textContent = d.caption || ''; cap.hidden = !d.caption;
    var pr = $('.lb-prompt', lb); pr.hidden = !d.prompt; $('blockquote', pr).textContent = d.prompt || '';
    var ln = $('.lb-link', lb); ln.hidden = !d.link; if (d.link) ln.href = d.link;
    $('[data-lb=open]', lb).href = d.full;
    $$('button', strip).forEach(function (b, n) { b.setAttribute('aria-current', String(n === at)); });
    // Scroll only the strip. scrollIntoView also scrolls the dialog in Safari,
    // which pushes the picture out of the window.
    var cur = strip.children[at];
    if (cur) strip.scrollTo({ left: cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    [1, -1].forEach(function (k) { var n = list[(at + k + list.length) % list.length]; if (n) (new Image()).src = n.full; });
    try { history.replaceState({ lb: true }, '', '#' + d.id); } catch (e) {}
    if (timer) restartTimer();
  }

  function open(li) {
    list = shown().map(function (x) { var d = data(x); d.index = items.indexOf(x); return d; });
    var start = Math.max(0, list.findIndex(function (d) { return d.index === items.indexOf(li); }));
    buildStrip();
    // One picture: no arrows, strip or slideshow.
    $$('.lb-nav, [data-lb=play]', lb).concat(strip).forEach(function (n) { n.hidden = list.length < 2; });
    var go = function () {
      if (!lb.open) lb.showModal();
      document.documentElement.style.overflow = 'hidden';
      show(start);
      $('[data-lb=close]', lb).focus({ preventScroll: true });
    };
    if (!pushed) { try { history.pushState({ lb: true }, ''); pushed = true; } catch (e) {} }
    var tile = $('img', li);
    if (document.startViewTransition && !calm.matches) {
      tile.style.viewTransitionName = 'pf-zoom';
      var t = vt(function () { tile.style.viewTransitionName = ''; go(); img.style.viewTransitionName = 'pf-zoom'; });
      t.finished.finally(function () { img.style.viewTransitionName = ''; });
    } else go();
  }

  function close(fromHistory) {
    if (!lb.open || closing) return;
    closing = true;
    stopPlay();
    var li = items[list[at].index], tile = $('img', li);
    var finish = function () {
      lb.close();
      closing = false;
      document.documentElement.style.overflow = '';
      try { history.replaceState(null, '', location.pathname + (filter === 'all' ? '' : '#' + filter)); } catch (e) {}
    };
    var r = tile.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) li.scrollIntoView({ block: 'center' });
    if (document.startViewTransition && !calm.matches) {
      img.style.viewTransitionName = 'pf-zoom';
      var t = vt(function () { img.style.viewTransitionName = ''; finish(); tile.style.viewTransitionName = 'pf-zoom'; });
      t.finished.finally(function () { tile.style.viewTransitionName = ''; });
    } else finish();
    $('a', li).focus({ preventScroll: true });
    if (pushed && !fromHistory) { ignorePop = true; history.back(); }
    pushed = false;
  }

  items.forEach(function (li) {
    $('a', li).addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); open(li);
    });
  });
  addEventListener('popstate', function () { if (ignorePop) { ignorePop = false; return; } if (lb.open) close(true); });
  lb.addEventListener('cancel', function (e) { e.preventDefault(); if (zoom > 1) resetZoom(true); else close(); });

  /* ---------- buttons and keys ---------- */
  var acts = {
    prev: function () { show(at - 1, -1); }, next: function () { show(at + 1, 1); },
    close: function () { close(); },
    info: function (b) { var on = lb.classList.toggle('no-info'); b.setAttribute('aria-pressed', String(!on)); resetZoom(); },
    zoom: function () { if (zoom > 1) resetZoom(true); else zoomAt(2.5, stage.clientWidth / 2, stage.clientHeight / 2, true); },
    play: function () { if (timer) stopPlay(); else startPlay(); },
    copy: function (b) {
      var done = function (ok) { b.textContent = ok ? 'copied' : 'copy failed'; setTimeout(function () { b.textContent = 'copy'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(list[at].prompt || '').then(function () { done(true); }, function () { done(false); }); else done(false);
    }
  };
  $$('[data-lb]', lb).forEach(function (b) {
    if (!acts[b.dataset.lb]) return;
    b.addEventListener('click', function () {
      if (b.dataset.lb === 'prev' || b.dataset.lb === 'next') stopPlay();
      acts[b.dataset.lb](b);
    });
  });
  lb.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('.lb-strip, .lb-info') && (e.key === ' ' || e.key === 'Enter')) return;
    var k = { ArrowLeft: 'prev', ArrowRight: 'next', ' ': 'play', i: 'info', '+': 'zoom', '=': 'zoom', '-': 'zoom' }[e.key];
    if (!k) return;
    if (k === 'zoom' && (e.key === '-') !== (zoom > 1)) return;
    e.preventDefault();
    if (k === 'prev' || k === 'next') stopPlay();
    acts[k]($('[data-lb=' + k + ']', lb));
  });
  $('[data-pf-play]') && $('[data-pf-play]').addEventListener('click', function () {
    var first = shown()[0]; if (!first) return;
    open(first); setTimeout(startPlay, 400);
  });

  /* ---------- slideshow ---------- */
  var bar = $('.lb-timer', lb);
  function restartTimer() {
    clearTimeout(timer);
    bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run');
    timer = setTimeout(function () { show(at + 1, 1); }, SLIDE);
  }
  function startPlay() { lb.style.setProperty('--slide', SLIDE + 'ms'); $('[data-lb=play]', lb).setAttribute('aria-pressed', 'true'); restartTimer(); }
  function stopPlay() { clearTimeout(timer); timer = null; bar.classList.remove('run'); $('[data-lb=play]', lb).setAttribute('aria-pressed', 'false'); }

  /* ---------- zoom, pan, pinch and swipe ---------- */
  var zoom = 1, tx = 0, ty = 0;
  function base() {
    // The rectangle the picture really fills inside its object-fit: contain box.
    var bw = img.clientWidth, bh = img.clientHeight, r = img.naturalWidth / img.naturalHeight || 1;
    var w = Math.min(bw, bh * r), h = w / r;
    return { x: img.offsetLeft + (bw - w) / 2, y: img.offsetTop + (bh - h) / 2, w: w, h: h, bw: bw, bh: bh };
  }
  function clamp() {
    // Keep the picture over the stage where it is bigger than the stage, and centred where it is smaller.
    var b = base(), sw = stage.clientWidth, sh = stage.clientHeight, ox = img.offsetLeft, oy = img.offsetTop;
    var w = b.w * zoom, h = b.h * zoom, L = ox + tx + (b.x - ox) * zoom, T = oy + ty + (b.y - oy) * zoom;
    if (w <= sw) tx += (sw - w) / 2 - L; else { if (L > 0) tx -= L; else if (L + w < sw) tx += sw - (L + w); }
    if (h <= sh) ty += (sh - h) / 2 - T; else { if (T > 0) ty -= T; else if (T + h < sh) ty += sh - (T + h); }
  }
  function paint(smooth) {
    img.style.transition = smooth && !calm.matches ? 'transform .3s cubic-bezier(.2, .8, .2, 1)' : 'none';
    // transform-origin is the image box's top left corner, so scale about that corner then move.
    img.style.transform = zoom === 1 ? '' : 'translate(' + tx + 'px,' + ty + 'px) scale(' + zoom + ')';
    stage.classList.toggle('zoomed', zoom > 1);
  }
  function zoomAt(z, cx, cy, smooth) {
    // cx, cy are stage coordinates that should stay under the finger or pointer.
    z = Math.min(6, Math.max(1, z));
    var ox = img.offsetLeft, oy = img.offsetTop;
    var lx = (cx - ox - tx) / zoom, ly = (cy - oy - ty) / zoom;
    zoom = z; tx = cx - ox - lx * z; ty = cy - oy - ly * z;
    if (zoom === 1) { tx = ty = 0; } else clamp();
    paint(smooth);
  }
  function resetZoom(smooth) { zoom = 1; tx = ty = 0; paint(smooth); }

  var pts = new Map(), start = null, moved = false, lastTap = 0;
  function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    moved = false;
    start = { pts: new Map(pts), zoom: zoom, tx: tx, ty: ty, t: Date.now() };
    if (pts.size === 2) { var p = [].slice.call(pts.values()); start.dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); start.mid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }
    if (zoom > 1) stage.classList.add('dragging');
    stopPlay();
  });
  stage.addEventListener('pointermove', function (e) {
    if (!pts.has(e.pointerId) || !start) return;
    var p = local(e); pts.set(e.pointerId, p);
    var s0 = start.pts.get(e.pointerId); if (!s0) return;
    var dx = p.x - s0.x, dy = p.y - s0.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    if (pts.size === 2 && start.dist) {
      var q = [].slice.call(pts.values()), d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y);
      var mid = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 };
      zoom = start.zoom; tx = start.tx + (mid.x - start.mid.x); ty = start.ty + (mid.y - start.mid.y);
      zoomAt(start.zoom * d / start.dist, mid.x, mid.y);
    } else if (pts.size === 1 && zoom > 1) {
      tx = start.tx + dx; ty = start.ty + dy; clamp(); paint();
    } else if (pts.size === 1) {
      // not zoomed: the picture follows a swipe
      img.style.transition = 'none';
      img.style.transform = Math.abs(dx) > Math.abs(dy) ? 'translateX(' + dx + 'px)' : (dy > 0 ? 'translateY(' + dy + 'px) scale(' + (1 - Math.min(dy, 300) / 1500) + ')' : '');
      glow.style.opacity = dy > 0 ? String(.45 * (1 - Math.min(dy, 300) / 300)) : '';
    }
  });
  function up(e) {
    if (!pts.has(e.pointerId)) return;
    var s0 = start && start.pts.get(e.pointerId), p = local(e);
    pts.delete(e.pointerId);
    stage.classList.remove('dragging');
    if (!s0) return;
    var dx = p.x - s0.x, dy = p.y - s0.y, fast = Date.now() - start.t < 500;
    if (pts.size) { start = { pts: new Map(pts), zoom: zoom, tx: tx, ty: ty, t: Date.now() }; return; }
    glow.style.opacity = '';
    if (start.pts.size === 1 && zoom === 1 && moved) {
      if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 80 || (fast && Math.abs(dx) > 30))) { img.style.transform = ''; show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); return; }
      if (dy > 120 || (fast && dy > 60)) { img.style.transform = ''; close(); return; }
      paint(true); return;
    }
    if (!moved && start.pts.size === 1) {
      var now = Date.now();
      if (now - lastTap < 300) { lastTap = 0; if (zoom > 1) resetZoom(true); else zoomAt(2.5, p.x, p.y, true); }
      else lastTap = now;
    }
    start = null;
  }
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    var p = local(e);
    zoomAt(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), p.x, p.y);
  }, { passive: false });
  addEventListener('resize', function () { if (lb.open) resetZoom(); });

  /* ---------- start from the address: #ai filters, #some-picture opens it ---------- */
  var h = decodeURIComponent(location.hash.slice(1));
  if (h && $('[data-pf-filter="' + h.replace(/"/g, '') + '"]')) setFilter(h, true);
  else if (h) {
    var target = document.getElementById(h);
    if (target && target.closest('.pf-item')) { history.replaceState(null, '', location.pathname); open(target.closest('.pf-item')); }
  }
})();
