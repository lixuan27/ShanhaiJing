/* 山海经 · 展示主页脚本：中英切换、导航、进场动画、懒加载、CG 播放器、灯箱、图鉴筛选、二维码（纯 JS，无依赖） */
(function () {
  'use strict';
  var D = document, H = D.documentElement;

  /* ---------- 中英切换：默认中文；?lang=en 或 localStorage 记忆 ---------- */
  var KEY = 'shanhaijing_site_lang';
  function setLang(l) {
    l = l === 'en' ? 'en' : 'zh';
    H.lang = l === 'en' ? 'en' : 'zh-CN';
    try { localStorage.setItem(KEY, l); } catch (e) {}
    D.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === l ? 'true' : 'false'); });
    var t = D.querySelector('meta[name="title-' + l + '"]'); if (t) D.title = t.content;
  }
  var q = /[?&]lang=(en|zh)/.exec(location.search), saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  setLang(q ? q[1] : (saved || 'zh'));
  D.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.l); }); });

  /* ---------- 顶栏 ---------- */
  var nav = D.querySelector('.nav');
  function onScroll() { nav.classList.toggle('sc', scrollY > 30); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var bg = D.querySelector('.burger');
  if (bg) bg.addEventListener('click', function () { nav.classList.toggle('open'); });
  D.querySelectorAll('.nav .links a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

  /* ---------- 进场动画与视频懒加载 ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var el = e.target;
      if (el.classList.contains('rv')) { if (e.isIntersecting) { el.classList.add('in'); io.unobserve(el); } return; }
      if (el.tagName === 'VIDEO') {            // 动图位用的静音循环视频：进入视野才加载并播放，离开即暂停
        if (e.isIntersecting) { if (!el.dataset.ok) { el.dataset.ok = 1; el.src = el.dataset.src; } var p = el.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!el.paused) el.pause();
      }
    });
  }, { rootMargin: '200px 0px' }) : null;
  D.querySelectorAll('.rv, video[data-src]').forEach(function (el) {
    if (io) io.observe(el); else { el.classList.add('in'); if (el.dataset.src) el.src = el.dataset.src; }
  });

  /* ---------- CG 播放器：<video> 播 mp4 / webm，都不支持时回退为动画 WebP ---------- */
  D.querySelectorAll('.player').forEach(function (pl) {
    var v = pl.querySelector('video'), btn = pl.querySelector('.play'), fb = pl.dataset.fallback;
    var can = !!(v && v.canPlayType && (v.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') || v.canPlayType('video/webm; codecs="vp9, opus"') || v.canPlayType('video/webm')));
    function fallback() {
      if (!fb || pl.dataset.fb) return; pl.dataset.fb = 1;
      var im = new Image(); im.src = fb; im.alt = pl.dataset.alt || ''; im.decoding = 'async';
      if (v) v.replaceWith(im); else pl.prepend(im); pl.classList.add('on');
    }
    if (!v) return;
    if (!can) { if (btn) btn.addEventListener('click', fallback); return; }
    v.addEventListener('error', fallback, true);
    if (btn) btn.addEventListener('click', function () { pl.classList.add('on'); v.controls = true; v.muted = false; var p = v.play(); if (p && p.catch) p.catch(function () { v.muted = true; v.play(); }); });
  });

  /* ---------- 灯箱（动图放大） ---------- */
  var lb = D.querySelector('.lb');
  if (lb) {
    var lbi = lb.querySelector('img'), lbp = lb.querySelector('p');
    D.querySelectorAll('[data-lb]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault(); lbi.src = a.dataset.lb;
        var c = a.closest('figure'); lbp.innerHTML = c && c.querySelector('figcaption') ? c.querySelector('figcaption').innerHTML : '';
        lb.classList.add('on');
      });
    });
    function close() { lb.classList.remove('on'); lbi.removeAttribute('src'); }
    lb.addEventListener('click', close);
    addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ---------- 图鉴筛选 ---------- */
  var tabs = D.querySelectorAll('.dex-tabs button'), sps = D.querySelectorAll('.dex .sp');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var f = b.dataset.f;
      sps.forEach(function (s) { s.hidden = !(f === 'all' || s.classList.contains(f) || s.dataset.h === f); });
    });
  });

  /* ---------- 二维码：字节模式、纠错等级 M、版本 1–10 ---------- */
  var QR = (function () {
    var EXP = [], LOG = [], x = 1, i;
    for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
    function rsRem(data, n) {
      var g = [1], k, j;
      for (k = 0; k < n; k++) { var ng = []; for (j = 0; j <= g.length; j++) ng[j] = 0; for (j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[k]); } g = ng; }
      var r = []; for (j = 0; j < n; j++) r[j] = 0;
      data.forEach(function (d) { var f = d ^ r.shift(); r.push(0); for (var j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f); });
      return r;
    }
    // 纠错等级 M：[每块纠错码字数, 第一组块数, 第一组每块数据码字, 第二组块数, 第二组每块数据码字]
    var ECM = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
    var ALN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
    function encode(text) {
      var bytes = Array.from(new TextEncoder().encode(text)), ver, e, cap;
      for (ver = 1; ver <= 10; ver++) { e = ECM[ver]; cap = e[1] * e[2] + e[3] * e[4]; if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break; }
      if (ver > 10) throw new Error('QR 文本过长');
      var bits = [];
      function put(v, n) { for (var k = n - 1; k >= 0; k--) bits.push((v >>> k) & 1); }
      put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
      put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
      var data = []; for (var k = 0; k < bits.length; k += 8) { var v = 0; for (var j = 0; j < 8; j++) v = v << 1 | bits[k + j]; data.push(v); }
      for (var p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xEC);
      // 分块、纠错、交织
      var blocks = [], off = 0, nb = e[1] + e[3];
      for (k = 0; k < nb; k++) { var len = k < e[1] ? e[2] : e[4]; var d = data.slice(off, off + len); off += len; blocks.push({ d: d, c: rsRem(d, e[0]) }); }
      var out = [], mx = Math.max(e[2], e[4]);
      for (k = 0; k < mx; k++) blocks.forEach(function (b) { if (k < b.d.length) out.push(b.d[k]); });
      for (k = 0; k < e[0]; k++) blocks.forEach(function (b) { out.push(b.c[k]); });
      return build(ver, out);
    }
    function build(ver, cw) {
      var n = ver * 4 + 17, M = [], F = [], y, x2;
      for (y = 0; y < n; y++) { M.push([]); F.push([]); for (x2 = 0; x2 < n; x2++) { M[y].push(false); F[y].push(false); } }
      function set(x, y, v) { M[y][x] = v; F[y][x] = true; }
      for (var i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var xx = c[0] + dx, yy = c[1] + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
          var dd = Math.max(Math.abs(dx), Math.abs(dy)); set(xx, yy, dd !== 2 && dd !== 4);
        }
      });
      var A = ALN[ver];
      for (var a = 0; a < A.length; a++) for (var b = 0; b < A.length; b++) {
        if ((a === 0 && b === 0) || (a === 0 && b === A.length - 1) || (a === A.length - 1 && b === 0)) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) set(A[a] + dx2, A[b] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
      }
      function fmt(mask) {
        var d = (0 << 3) | mask, r = d; for (var k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        var bits = ((d << 10) | r) ^ 0x5412, bit = function (k) { return ((bits >>> k) & 1) === 1; };
        for (k = 0; k <= 5; k++) set(8, k, bit(k));
        set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
        for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
        for (k = 0; k < 8; k++) set(n - 1 - k, 8, bit(k));
        for (k = 8; k < 15; k++) set(8, n - 15 + k, bit(k));
        set(8, n - 8, true);
      }
      fmt(0);
      if (ver >= 7) {
        var r = ver; for (var k = 0; k < 12; k++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
        var vb = (ver << 12) | r;
        for (k = 0; k < 18; k++) { var bt = ((vb >>> k) & 1) === 1, aa = n - 11 + k % 3, bb = Math.floor(k / 3); set(aa, bb, bt); set(bb, aa, bt); }
      }
      // 数据之字形填充
      var idx = 0, total = cw.length * 8;
      for (var right = n - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) {
          var xx = right - j, up = ((right + 1) & 2) === 0, yy = up ? n - 1 - vert : vert;
          if (!F[yy][xx] && idx < total) { M[yy][xx] = ((cw[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1; idx++; }
        }
      }
      function maskFn(m, x, y) {
        switch (m) {
          case 0: return (x + y) % 2 === 0; case 1: return y % 2 === 0; case 2: return x % 3 === 0; case 3: return (x + y) % 3 === 0;
          case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; case 5: return x * y % 2 + x * y % 3 === 0;
          case 6: return (x * y % 2 + x * y % 3) % 2 === 0; default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
      }
      function apply(m) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!F[y][x] && maskFn(m, x, y)) M[y][x] = !M[y][x]; }
      function penalty() {   // 简化罚分：连续同色、2×2 色块、深浅比例
        var p = 0, y, x, run, dark = 0;
        for (y = 0; y < n; y++) { run = 1; for (x = 1; x < n; x++) { if (M[y][x] === M[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
        for (x = 0; x < n; x++) { run = 1; for (y = 1; y < n; y++) { if (M[y][x] === M[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
        for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
        for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (M[y][x]) dark++;
        return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
      }
      var best = 0, bp = 1e9;
      for (var m = 0; m < 8; m++) { apply(m); fmt(m); var pp = penalty(); if (pp < bp) { bp = pp; best = m; } apply(m); }
      apply(best); fmt(best);
      return M;
    }
    function svg(text, fg) {
      var M = encode(text), n = M.length, q = 4, d = '';
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * q) + ' ' + (n + 2 * q) + '" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#f6ecd6"/><path d="' + d + '" fill="' + (fg || '#1a120c') + '"/></svg>';
    }
    return { svg: svg };
  })();
  D.querySelectorAll('[data-qr]').forEach(function (el) { try { el.innerHTML = QR.svg(el.dataset.qr); } catch (e) { el.textContent = el.dataset.qr; } });
  window.SHJ_QR = QR;
})();
