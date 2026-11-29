/* ============================================================
   Motion Lab · 18 交互动效逻辑（原生 JS，无依赖）
   ============================================================ */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const spring = 'cubic-bezier(.34,1.4,.64,1)';
  const D = document.documentElement;

  /* ---------------- 全局主题 ---------------- */
  function applyTheme(t) {
    D.setAttribute('data-theme', t);
    try { localStorage.setItem('lg-theme', t); } catch (e) {}
  }
  $('#mTheme').addEventListener('click', () => {
    applyTheme(D.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ---------------- 导航 ---------------- */
  const TITLES = ['卡片放大','选中展开','标签滑动','卡片甩动','菜单弹出','主题脉冲','下拉刷新','标题收缩','骨架屏','浮动标签','拖拽排序','滑动删除','侧滑返回','视差头图','吸顶分类','底部导航','底部抽屉','吸顶标题'];
  const nav = $('#mNav');
  TITLES.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.i = i + 1;
    b.innerHTML = '<i>' + String(i + 1).padStart(2, '0') + '</i><span>' + t + '</span>';
    b.addEventListener('click', () => {
      $('#d' + (i + 1)).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(b);
  });
  const navBtns = $$('button', nav);
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const idx = +e.target.dataset.index;
      navBtns.forEach((b, i) => b.classList.toggle('on', i + 1 === idx));
    });
  }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
  $$('.demo').forEach(d => io.observe(d));

  /* ============================================================
     1 · 点击卡片放大（FLIP + 反向弹簧）
     ============================================================ */
  (function () {
    const surface = $('#d1').querySelector('.stage-surface');
    const grid = $('#d1Grid');
    const overlay = $('#d1Overlay');
    const detail = $('#d1Detail');
    const back = $('#d1Back');
    const DATA = {
      speed: { ico: '⚡', label: '导出速度', val: '6.2', unit: '×', path: 'M0 150 L60 138 L120 142 L180 96 L240 112 L300 60 L360 76 L420 26 L480 34 L540 8 L600 16 L660 3 L720 10', desc: '离屏层缓存与 GPU 硬编快路径叠加，长视频导出速度实测提升 3.6%～6.0%，逐帧兜底保证每一帧都落盘。' },
      quality: { ico: '🧊', label: '折射精度', val: '98', unit: '%', path: 'M0 110 L60 104 L120 108 L180 78 L240 84 L300 62 L360 68 L420 44 L480 50 L540 30 L600 36 L660 18 L720 12', desc: 'UV 折射、内部放大、色散与菲涅尔边缘光全参数可调，HIGH 档使用完整 AGSL 着色器管线。' },
      battery: { ico: '🔋', label: '功耗占比', val: '4.1', unit: '%', path: 'M0 40 L60 46 L120 42 L180 68 L240 64 L300 92 L360 86 L420 116 L480 108 L540 132 L600 126 L660 146 L720 140', desc: '离屏渲染只缓存静止图层，导出期间复用同一管线，避免重复分配带来的额外功耗。' }
    };
    let active = null;
    function open(card) {
      const d = DATA[card.dataset.key];
      detail.innerHTML =
        '<span class="big-ico">' + d.ico + '</span>' +
        '<h3>' + d.label + '</h3>' +
        '<div class="big-val">' + d.val + '<small>' + d.unit + '</small></div>' +
        '<svg class="big-chart" viewBox="0 0 720 160" preserveAspectRatio="none"><defs><linearGradient id="g1" x1="0" x2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc-2)"/></linearGradient></defs><path d="' + d.path + '"/></svg>' +
        '<p>' + d.desc + '</p>';
      const sr = surface.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      const dx = cr.left - sr.left, dy = cr.top - sr.top;
      const sx = cr.width / sr.width, sy = cr.height / sr.height;
      active = card;
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      overlay.style.transformOrigin = 'top left';
      overlay.style.borderRadius = '22px';
      overlay.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', borderRadius: '22px', opacity: 1 },
        { transform: 'translate(0,0) scale(1,1)', borderRadius: '26px', opacity: 1 }
      ], { duration: 560, easing: 'cubic-bezier(.22,1.2,.36,1)', fill: 'both' });
      detail.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 420, delay: 160, easing: spring, fill: 'both' });
    }
    function close() {
      if (!active) return;
      const card = active; active = null;
      const sr = surface.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      const dx = cr.left - sr.left, dy = cr.top - sr.top;
      const sx = cr.width / sr.width, sy = cr.height / sr.height;
      const a = overlay.animate([
        { transform: 'translate(0,0) scale(1,1)', borderRadius: '26px', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', borderRadius: '22px', opacity: 0 }
      ], { duration: 520, easing: 'cubic-bezier(.34,1.2,.64,1)', fill: 'both' });
      a.onfinish = () => {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
        overlay.style.transform = '';
        overlay.getAnimations().forEach(x => x.cancel());
        detail.innerHTML = '';
      };
    }
    grid.addEventListener('click', e => {
      const c = e.target.closest('.mcard'); if (c) open(c);
    });
    back.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  })();

  /* ============================================================
     2 · 选中展开（互斥手风琴 + 弹性让位）
     ============================================================ */
  (function () {
    const list = $('#d2List');
    const items = $$('.d2-item', list);
    function setHeight(item, open) {
      const panel = $('.d2-panel', item);
      panel.style.height = open ? panel.scrollHeight + 'px' : '0px';
    }
    function select(target) {
      items.forEach(it => {
        const on = it === target;
        it.classList.toggle('on', on);
        it.style.setProperty('--dc', it.dataset.color);
        it.style.background = on
          ? 'color-mix(in srgb,' + it.dataset.color + ' 18%, var(--card-2))'
          : '';
        it.style.boxShadow = on ? '0 14px 34px ' + it.dataset.color + '38' : '';
        setHeight(it, on);
      });
    }
    items.forEach(it => {
      $('.d2-row', it).addEventListener('click', () => select(it.classList.contains('on') ? null : it));
      it.style.setProperty('--dc', it.dataset.color);
    });
    requestAnimationFrame(() => select(items[1]));
  })();

  /* ============================================================
     3 · 标签页滑动（手势 + 指示器变形）
     ============================================================ */
  (function () {
    const tabs = $$('.d3-tab');
    const ind = $('#d3Ind');
    const vp = $('#d3Viewport');
    const pages = $('#d3Pages');
    const tabsEl = $('#d3Tabs');
    let cur = 0, n = tabs.length, startX = 0, drag = false, delta = 0, base = 0;
    function moveInd(i, ratio) {
      const w = tabsEl.clientWidth / n;
      const center = w * (i + .5);
      ind.style.width = (w * .5 * (ratio > 0 ? 1 + Math.min(ratio, 1) * .4 : 1)) + 'px';
      ind.style.transform = 'translateX(' + (center - w * .25) + 'px)';
    }
    function setPage(i, animate) {
      cur = clamp(i, 0, n - 1);
      tabs.forEach((t, j) => t.classList.toggle('on', j === cur));
      pages.style.transition = animate ? 'transform .55s cubic-bezier(.22,1.3,.36,1)' : 'none';
      pages.style.transform = 'translateX(' + (-cur * 100) + '%)';
      moveInd(cur, 0);
    }
    tabs.forEach(t => t.addEventListener('click', () => setPage(+t.dataset.i, true)));
    vp.addEventListener('pointerdown', e => { drag = true; startX = e.clientX; delta = 0; base = -cur * vp.clientWidth; pages.style.transition = 'none'; vp.setPointerCapture(e.pointerId); });
    vp.addEventListener('pointermove', e => {
      if (!drag) return;
      delta = e.clientX - startX;
      const d = delta + (delta > 0 && cur === 0 ? delta * 2 : 0) + (delta < 0 && cur === n - 1 ? delta * 2 : 0);
      pages.style.transform = 'translateX(' + (base * vp.clientWidth / vp.clientWidth + d) + 'px)';
      moveInd(cur, Math.abs(delta) / vp.clientWidth);
    });
    function end() {
      if (!drag) return; drag = false;
      const threshold = vp.clientWidth * .22;
      if (delta < -threshold) setPage(cur + 1, true);
      else if (delta > threshold) setPage(cur - 1, true);
      else setPage(cur, true);
      delta = 0;
    }
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    window.addEventListener('resize', () => { setPage(cur, false); });
    requestAnimationFrame(() => setPage(0, false));
  })();

  /* ============================================================
     4 · 卡片堆叠甩动
     ============================================================ */
  (function () {
    const stack = $('#d4Stack');
    const tip = $('#d4Tip');
    let top = null, sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, dragging = false, vx = 0;
    function refresh() {
      const cards = $$('.d4-card', stack);
      cards.forEach((c, i) => {
        c.style.setProperty('--i', i);
        c.style.transform = 'translateY(' + (i * 8) + 'px) scale(' + (1 - i * .04) + ')';
        c.style.opacity = i < 4 ? '1' : '0';
        c.style.pointerEvents = i === 0 ? 'auto' : 'none';
        c.style.zIndex = String(10 - i);
      });
      if (!cards.length) tip.textContent = '卡片已全部甩出 · 点击重置';
    }
    function bind(c) {
      c.addEventListener('pointerdown', e => {
        if (c !== $$('.d4-card', stack)[0]) return;
        top = c; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = performance.now(); vx = 0; dragging = true;
        c.style.transition = 'none';
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (!dragging || top !== c) return;
        dx = e.clientX - sx; dy = e.clientY - sy;
        const dt = Math.max(1, performance.now() - t0);
        vx = dx / dt * 1000;
        c.style.transform = 'translate(' + dx + 'px,' + (dy * .35) + 'px) rotate(' + clamp(dx / 14, -26, 26) + 'deg)';
        c.style.opacity = String(clamp(1 - Math.abs(dx) / 420, .35, 1));
      });
      function end() {
        if (!dragging || top !== c) return;
        dragging = false;
        const fly = Math.abs(dx) > 120 || Math.abs(vx) > 650;
        if (fly) {
          const dir = dx >= 0 ? 1 : -1;
          c.style.transition = 'transform .42s cubic-bezier(.3,.1,.6,1),opacity .42s';
          c.style.transform = 'translate(' + (dir * 620) + 'px,' + (dy + 160) + 'px) rotate(' + (dir * 48) + 'deg)';
          c.style.opacity = '0';
          c.addEventListener('transitionend', () => { c.remove(); refresh(); }, { once: true });
        } else {
          c.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1),opacity .4s';
          c.style.transform = '';
          c.style.opacity = '';
        }
      }
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
    }
    $$('.d4-card', stack).forEach(bind);
    $('#d4Reset').addEventListener('click', () => {
      const html = stack.dataset.origin || (stack.dataset.origin = stack.innerHTML);
      stack.innerHTML = html;
      $$('.d4-card', stack).forEach(bind);
      refresh();
      tip.textContent = '拖住卡片左右甩动';
    });
    refresh();
  })();

  /* ============================================================
     5 · 菜单弹出 / 关闭
     ============================================================ */
  (function () {
    const fab = $('#d5Fab');
    const grid = $('#d5Grid');
    const bd = $('#d5Backdrop');
    let open = false;
    function toggle(v) {
      open = v === undefined ? !open : v;
      grid.classList.toggle('on', open);
      bd.classList.toggle('on', open);
      fab.innerHTML = open ? '<i>✕</i>' : '＋';
      fab.style.transform = open ? 'rotate(135deg)' : 'rotate(0deg)';
      fab.style.transition = 'transform .5s cubic-bezier(.34,1.5,.64,1)';
      if (open) {
        $$('button', grid).forEach((b, i) => {
          b.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 380, delay: i * 26, easing: spring, fill: 'both' });
        });
      }
    }
    fab.addEventListener('click', () => toggle());
    bd.addEventListener('click', () => toggle(false));
    $$('button', grid).forEach(b => b.addEventListener('click', () => toggle(false)));
  })();

  /* ============================================================
     6 · 主题切换脉冲（圆形扩散）
     ============================================================ */
  (function () {
    const box = $('#d6Box');
    const state = $('#d6State');
    const radios = $$('input', box);
    const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    function resolve(v) { return v === 'auto' ? (prefersDark() ? 'dark' : 'light') : v; }
    radios.forEach(r => r.addEventListener('change', e => {
      const target = resolve(e.target.value);
      state.textContent = e.target.value === 'auto' ? '跟随系统 · ' + (target === 'dark' ? '深色' : '浅色') : (target === 'dark' ? '深色' : '浅色');
      const rect = e.target.closest('.d6-opt').getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 2.05;
      const p = $('.d6-pulse');
      p.style.left = (cx - 10) + 'px';
      p.style.top = (cy - 10) + 'px';
      p.style.width = p.style.height = '20px';
      p.style.background = target === 'dark' ? '#0b0e1a' : '#eef2f7';
      p.style.opacity = '1';
      p.animate([{ transform: 'scale(0)' }, { transform: 'scale(' + R + ')' }],
        { duration: 620, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both' }).onfinish = () => {
          applyTheme(target);
          p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' });
        };
    }));
    // 同步页面主题到单选框
    radios.forEach(r => { if (r.value === D.getAttribute('data-theme')) r.checked = true; });
  })();

  /* ============================================================
     7 · 弹性下拉刷新
     ============================================================ */
  (function () {
    const scroll = $('#d7Scroll');
    const list = $('#d7List');
    const refresh = $('#d7Refresh');
    const ico = $('#d7Ico');
    const txt = $('#d7Txt');
    const NAMES = [
      ['🧊', '液态玻璃光学', 'UV 折射 · 色散'], ['🖼', '照片水印', '14 种品牌 Logo'],
      ['🎬', '视频水印', 'GPU 硬编快路径'], ['🎞', '动态照片', '双格式自动截取'],
      ['🔤', '字体灵活', '默认 / 系统双模式'], ['⚡', '性能优化', '离屏层缓存']
    ];
    let stamp = 0;
    function render() {
      list.innerHTML = NAMES.map((x, i) =>
        '<div class="d7-row"><i>' + x[0] + '</i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><em style="margin-left:auto;font-size:10px;color:var(--ink-2)">0' + (i + 1 + stamp % 2) + '</em></div>'
      ).join('');
    }
    render();
    let pulling = false, sy = 0, pull = 0, loading = false;
    const H = 68;
    function paint() {
      refresh.style.height = pull + 'px';
      ico.style.transform = 'rotate(' + (pull / H * 360) + 'deg)';
      txt.textContent = loading ? '正在刷新…' : (pull >= H ? '松开立即刷新' : '下拉刷新');
      scroll.style.transform = 'translateY(' + (pull * .18) + 'px)';
    }
    scroll.addEventListener('pointerdown', e => {
      if (loading || scroll.scrollTop > 1) return;
      pulling = true; sy = e.clientY; scroll.setPointerCapture(e.pointerId);
    });
    scroll.addEventListener('pointermove', e => {
      if (!pulling || loading) return;
      const raw = Math.max(0, e.clientY - sy);
      pull = H * (1 - Math.exp(-raw / 220)); // 阻尼衰减
      paint();
    });
    function end() {
      if (!pulling) return; pulling = false;
      if (pull >= H * .62) {
        loading = true; txt.textContent = '正在刷新…';
        refresh.style.transition = 'height .35s cubic-bezier(.34,1.4,.64,1)';
        refresh.style.height = H + 'px';
        scroll.style.transition = 'transform .35s cubic-bezier(.34,1.4,.64,1)';
        scroll.style.transform = 'translateY(' + (H * .18) + 'px)';
        setTimeout(() => {
          stamp++; render(); loading = false; pull = 0;
          refresh.style.transition = 'height .55s cubic-bezier(.34,1.56,.64,1),opacity .3s';
          scroll.style.transition = 'transform .55s cubic-bezier(.34,1.56,.64,1)';
          paint();
          txt.textContent = '刷新完成';
          setTimeout(() => { txt.textContent = '下拉刷新'; refresh.style.transition = ''; scroll.style.transition = ''; }, 800);
        }, 900);
      } else {
        pull = 0;
        refresh.style.transition = 'height .55s cubic-bezier(.34,1.56,.64,1)';
        scroll.style.transition = 'transform .55s cubic-bezier(.34,1.56,.64,1)';
        paint();
        setTimeout(() => { refresh.style.transition = ''; scroll.style.transition = ''; }, 560);
      }
    }
    scroll.addEventListener('pointerup', end);
    scroll.addEventListener('pointercancel', end);
  })();

  /* ============================================================
     8 · 大标题滚动收缩
     ============================================================ */
  (function () {
    const scroll = $('#d8Scroll');
    const title = $('#d8Title');
    const nav = $('#d8Nav');
    const span = $('span', nav);
    const MAX = 130;
    function update() {
      const y = clamp(scroll.scrollTop, 0, MAX);
      const p = y / MAX;
      const s = 1 - .62 * p;
      title.style.transform = 'translate(' + (p * 34) + 'px,' + (p * -58) + 'px) scale(' + s + ')';
      title.style.opacity = String(1 - p * .35);
      span.style.opacity = String(p);
      span.style.transform = 'translateY(' + ((1 - p) * 8) + 'px)';
      nav.classList.toggle('solid', scroll.scrollTop > 56);
    }
    scroll.addEventListener('scroll', update, { passive: true });
    update();
  })();

  /* ============================================================
     9 · 骨架屏扫光渐显
     ============================================================ */
  (function () {
    const sk = $('#d9Skeleton');
    const real = $('#d9Real');
    const btn = $('#d9Reload');
    let timer = null;
    function load() {
      sk.classList.remove('hide');
      real.classList.remove('show');
      btn.disabled = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        sk.classList.add('hide');
        real.classList.add('show');
        btn.disabled = false;
      }, 1500);
    }
    btn.addEventListener('click', load);
    load();
  })();

  /* ============================================================
     10 · 浮动标签与错误抖动
     ============================================================ */
  (function () {
    const form = $('#d10Form');
    const fields = $$('.d10-field', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      let bad = 0;
      fields.forEach(f => {
        const input = $('input', f);
        let ok = input.value.trim().length > 0;
        if (input.id === 'd10Email' && ok) ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value);
        if (input.id === 'd10Pwd' && ok) ok = input.value.length >= 6;
        f.classList.remove('shake');
        void f.offsetWidth;
        if (!ok) { f.classList.add('invalid', 'shake'); bad++; }
        else f.classList.remove('invalid');
      });
      if (!bad) {
        const b = $('button[type=submit]', form);
        b.textContent = '✓ 校验通过';
        setTimeout(() => { b.textContent = '提交表单'; }, 1600);
      }
    });
    fields.forEach(f => $('input', f).addEventListener('input', () => f.classList.remove('invalid')));
  })();

  /* ============================================================
     11 · 长按拖拽排序（FLIP 让位）
     ============================================================ */
  (function () {
    const list = $('#d11List');
    let items = $$('.d11-item', list);
    let dragEl = null, startY = 0, offset = 0, holdTimer = null, moved = false;
    function positions() {
      const m = new Map();
      items.forEach(it => m.set(it, it.getBoundingClientRect().top));
      return m;
    }
    function flip(prev) {
      items.forEach(it => {
        const dy = prev.get(it) - it.getBoundingClientRect().top;
        if (!dy) return;
        it.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 420, easing: 'cubic-bezier(.34,1.4,.64,1)' });
      });
    }
    function beginDrag(el) {
      dragEl = el; moved = true;
      el.classList.add('dragging');
      el.style.transition = 'box-shadow .3s,background .3s';
    }
    items.forEach(it => {
      it.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        startY = e.clientY; offset = 0; moved = false;
        const el = it;
        holdTimer = setTimeout(() => beginDrag(el), 350);
        it.setPointerCapture(e.pointerId);
      });
      it.addEventListener('pointermove', e => {
        if (!moved) {
          offset = e.clientY - startY;
          if (Math.abs(offset) > 12) clearTimeout(holdTimer);
          return;
        }
        if (dragEl !== it) return;
        e.preventDefault();
        const y = e.clientY;
        it.style.transform = 'translateY(' + (y - startY - it.getBoundingClientRect().height / 2) + 'px) scale(1.03)';
        const others = items.filter(x => x !== it);
        const target = others.find(x => {
          const r = x.getBoundingClientRect();
          return y > r.top && y < r.bottom;
        });
        if (target) {
          const prev = positions();
          const from = items.indexOf(it), to = items.indexOf(target);
          if (from < to) list.insertBefore(it, target.nextSibling);
          else list.insertBefore(it, target);
          items = $$('.d11-item', list);
          flip(prev);
        }
      });
      function end() {
        clearTimeout(holdTimer);
        if (!moved) return;
        it.classList.remove('dragging');
        it.style.transition = 'transform .5s cubic-bezier(.34,1.56,.64,1),box-shadow .3s,background .3s';
        it.style.transform = '';
        dragEl = null; moved = false;
        setTimeout(() => { it.style.transition = ''; }, 520);
      }
      it.addEventListener('pointerup', end);
      it.addEventListener('pointercancel', end);
    });
  })();

  /* ============================================================
     12 · 滑动删除 / 撤销
     ============================================================ */
  (function () {
    const list = $('#d12List');
    const toast = $('#d12Toast');
    const msg = $('#d12Msg');
    const undo = $('#d12Undo');
    const DATA = [
      ['🧊', '液态玻璃光学'], ['🖼', '照片水印'], ['🎬', '视频水印'],
      ['🎞', '动态照片'], ['🔤', '字体与主题'], ['⚡', '导出管线']
    ];
    let timer = null, last = null;
    function render() {
      list.innerHTML = DATA.map((x, i) =>
        '<div class="d12-item" data-i="' + i + '"><span>删除</span><div class="front"><i>' + x[0] + '</i><span>' + x[1] + '</span></div></div>'
      ).join('');
      $$('.d12-item', list).forEach(bind);
    }
    function bind(item) {
      const front = $('.front', item);
      let sx = 0, dx = 0, dragging = false;
      front.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; dx = 0; front.style.transition = 'none'; front.setPointerCapture(e.pointerId); });
      front.addEventListener('pointermove', e => {
        if (!dragging) return;
        dx = clamp(e.clientX - sx, -item.clientWidth, 0);
        front.style.transform = 'translateX(' + dx + 'px)';
      });
      function end() {
        if (!dragging) return; dragging = false;
        const half = -item.clientWidth / 2;
        if (dx <= half) {
          const i = +item.dataset.i;
          last = { i: i, node: DATA[i] };
          item.classList.add('deleted');
          msg.textContent = '已删除「' + DATA[i][1] + '」';
          toast.classList.add('on');
          clearTimeout(timer);
          timer = setTimeout(() => toast.classList.remove('on'), 5000);
          setTimeout(() => { if (item.parentNode) item.remove(); }, 460);
        } else {
          front.style.transition = 'transform .5s cubic-bezier(.34,1.56,.64,1)';
          front.style.transform = '';
        }
      }
      front.addEventListener('pointerup', end);
      front.addEventListener('pointercancel', end);
    }
    undo.addEventListener('click', () => {
      if (!last) return;
      toast.classList.remove('on');
      clearTimeout(timer);
      const node = document.createElement('div');
      node.className = 'd12-item';
      node.dataset.i = String(last.i);
      node.innerHTML = '<span>删除</span><div class="front"><i>' + last.node[0] + '</i><span>' + last.node[1] + '</span></div>';
      list.insertBefore(node, list.children[last.i] || null);
      node.animate([{ opacity: 0, transform: 'translateX(-40px) scale(.94)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      bind(node);
      last = null;
    });
    render();
  })();

  /* ============================================================
     13 · 侧滑返回视差
     ============================================================ */
  (function () {
    const phone = $('.d13-phone');
    const cur = $('#d13Cur');
    const prev = $('#d13Prev');
    const mask = $('#d13Mask');
    let dragging = false, sx = 0, sy = 0, p = 0, t0 = 0, vx = 0;
    const W = () => phone.clientWidth;
    function paint(v) {
      p = clamp(v, 0, 1);
      cur.style.transform = 'translateX(' + (p * W()) + 'px)';
      prev.style.transform = 'translateX(' + (-(1 - p) * W() / 3) + 'px)';
      prev.style.opacity = String(.4 + p * .6);
      mask.style.opacity = String((1 - p) * .55);
    }
    phone.addEventListener('pointerdown', e => {
      const r = phone.getBoundingClientRect();
      if (e.clientX - r.left > 46) return;
      dragging = true; sx = e.clientX; sy = e.clientY; t0 = performance.now(); vx = 0;
      cur.style.transition = prev.style.transition = mask.style.transition = 'none';
      phone.setPointerCapture(e.pointerId);
    });
    phone.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (dy > Math.abs(dx) * 1.4) { dragging = false; reset(); return; }
      vx = dx / Math.max(1, performance.now() - t0) * 1000;
      paint(dx / W());
    });
    function settle() {
      if (!dragging) return; dragging = false;
      const done = p > .42 || vx > 700;
      cur.style.transition = prev.style.transition = mask.style.transition = 'transform .55s cubic-bezier(.22,1.3,.36,1),opacity .5s';
      paint(done ? 1 : 0);
      if (done) setTimeout(() => { cur.style.transition = 'none'; paint(0); }, 620);
    }
    function reset() { cur.style.transition = prev.style.transition = mask.style.transition = 'transform .5s cubic-bezier(.34,1.4,.64,1),opacity .4s'; paint(0); }
    phone.addEventListener('pointerup', settle);
    phone.addEventListener('pointercancel', settle);
    paint(0);
  })();

  /* ============================================================
     14 · 视差头图
     ============================================================ */
  (function () {
    const scroll = $('#d14Scroll');
    const hero = $('#d14Hero');
    const img = $('img', hero);
    let overscroll = 0, startY = 0, pulling = false;
    function update() {
      const s = scroll.scrollTop;
      img.style.transform = 'translateY(' + (s * .5 + overscroll * .35) + 'px) scale(' + (1 + Math.max(0, overscroll) / 600) + ')';
    }
    scroll.addEventListener('scroll', update, { passive: true });
    scroll.addEventListener('pointerdown', e => { if (scroll.scrollTop <= 0) { pulling = true; startY = e.clientY; } });
    scroll.addEventListener('pointermove', e => {
      if (!pulling) return;
      overscroll = Math.max(0, e.clientY - startY);
      img.style.transition = 'none';
      update();
    });
    function end() {
      if (!pulling) return; pulling = false;
      overscroll = 0;
      img.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)';
      update();
      setTimeout(() => { img.style.transition = ''; }, 620);
    }
    scroll.addEventListener('pointerup', end);
    scroll.addEventListener('pointercancel', end);
    update();
  })();

  /* ============================================================
     15 · 吸顶分类标签
     ============================================================ */
  (function () {
    const scroll = $('#d15Scroll');
    const tabs = $$('#d15Tabs button');
    const ind = $('#d15Ind');
    const secs = $$('.d15-sec', scroll);
    let clicking = false;
    function setInd(i) {
      tabs.forEach((b, j) => b.classList.toggle('on', j === i));
      ind.style.transform = 'translateX(' + (i * 100) + '%)';
    }
    tabs.forEach((b, i) => b.addEventListener('click', () => {
      clicking = true;
      setInd(i);
      scroll.scrollTo({ top: secs[i].offsetTop - scroll.offsetTop, behavior: 'smooth' });
      setTimeout(() => { clicking = false; }, 700);
    }));
    scroll.addEventListener('scroll', () => {
      if (clicking) return;
      const y = scroll.scrollTop + 24;
      let idx = 0;
      secs.forEach((s, i) => { if (s.offsetTop - scroll.offsetTop <= y) idx = i; });
      setInd(idx);
    }, { passive: true });
    setInd(0);
  })();

  /* ============================================================
     16 · 底部导航水滴胶囊
     ============================================================ */
  (function () {
    const nav = $('#d16Nav');
    const pill = $('#d16Pill');
    const btns = $$('button', nav);
    const pages = $$('.d16-page');
    let cur = 0, phase = 0, timer = null;
    const W = () => 100 / btns.length;
    function place(i, width, height, radius) {
      pill.style.width = W() + '%';
      pill.style.transform = 'translateX(' + (i * 100) + '%)';
      pill.style.height = height + 'px';
      pill.style.borderRadius = radius + 'px';
      if (width) pill.style.width = 'calc(' + W() + '% + ' + width + 'px)';
    }
    btns.forEach((b, i) => b.addEventListener('click', () => {
      if (i === cur) return;
      const dir = i > cur ? 1 : -1;
      const from = cur; cur = i;
      btns.forEach((x, j) => x.classList.toggle('on', j === i));
      b.classList.add('tap');
      setTimeout(() => b.classList.remove('tap'), 180);

      // 水滴形变：前沿先到 → 拉长压扁 → 后沿跟上 → 弹簧停稳
      clearTimeout(timer);
      pill.style.transition = 'transform .26s cubic-bezier(.4,0,.6,1),width .26s cubic-bezier(.4,0,.6,1),height .2s,border-radius .2s';
      place(from, 34 * dir, 34, 17);
      pill.style.transform = 'translateX(calc(' + (from * 100) + '% + ' + (dir * 22) + 'px))';
      timer = setTimeout(() => {
        pill.style.transition = 'transform .42s cubic-bezier(.22,1.32,.36,1),width .45s cubic-bezier(.34,1.5,.64,1),height .35s cubic-bezier(.34,1.5,.64,1),border-radius .35s';
        place(cur, 16 * dir, 42, 21);
        pill.style.transform = 'translateX(calc(' + (cur * 100) + '% - ' + (dir * 12) + 'px))';
        setTimeout(() => { place(cur, 0, 42, 21); }, 90);
      }, 210);

      pages.forEach((p, j) => {
        p.classList.toggle('on', j === i);
        if (j === i) {
          p.style.transform = 'translateX(' + (dir * 34) + 'px)';
          p.style.opacity = '0';
          requestAnimationFrame(() => { p.style.transform = ''; p.style.opacity = ''; });
        }
      });
    }));
    place(0, 0, 42, 21);
  })();

  /* ============================================================
     17 · 底部弹窗抽屉
     ============================================================ */
  (function () {
    const phone = $('.d17-phone');
    const sheet = $('#d17Sheet');
    const handle = $('#d17Handle');
    const bd = $('#d17Backdrop');
    let open = false, startY = 0, dy = 0, dragging = false, t0 = 0, vy = 0;
    const H = () => sheet.clientHeight;
    function setOpen(v) {
      open = v;
      phone.classList.toggle('open', open);
      bd.classList.toggle('on', open);
      if (!open) { sheet.style.transform = ''; sheet.style.transition = ''; }
    }
    $('#d17Open').addEventListener('click', () => setOpen(true));
    bd.addEventListener('click', () => setOpen(false));
    handle.addEventListener('pointerdown', e => {
      if (!open) return;
      dragging = true; startY = e.clientY; dy = 0; t0 = performance.now(); vy = 0;
      sheet.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
      if (!dragging) return;
      const raw = e.clientY - startY;
      dy = raw > 0 ? raw : raw * .28; // 上拖阻力
      vy = dy / Math.max(1, performance.now() - t0) * 1000;
      sheet.style.transform = 'translateY(' + dy + 'px)';
      bd.style.opacity = String(clamp(.35 * (1 - Math.max(0, dy) / H()), 0, .35));
    });
    function end() {
      if (!dragging) return; dragging = false;
      bd.style.opacity = '';
      sheet.style.transition = 'transform .6s cubic-bezier(.22,1.28,.36,1)';
      if (dy > H() / 3 || vy > 700) setOpen(false);
      else { sheet.style.transform = 'translateY(0)'; }
    }
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  })();

  /* ============================================================
     18 · 吸顶标题（视差 + 飞入导航 + 速度吸附）
     ============================================================ */
  (function () {
    const scroll = $('#d18Scroll');
    const hero = $('#d18Hero');
    const img = $('img', hero);
    const title = $('#d18Title');
    const nav = $('#d18Nav');
    const navTitle = $('#d18NavTitle');
    let overscroll = 0, startY = 0, pulling = false, lastY = 0, lastT = 0, vScroll = 0, snapTimer = null;
    const MAX = 150;
    function update() {
      const y = clamp(scroll.scrollTop, 0, 400);
      const p = clamp(y / MAX, 0, 1);
      img.style.transform = 'translateY(' + (y * .5 + overscroll * .4) + 'px) scale(' + (1 + Math.max(0, overscroll) / 520) + ')';
      hero.style.filter = 'brightness(' + (1 - p * .35) + ')';
      const s = 1 - .58 * p;
      title.style.transform = 'translate(' + (p * 60) + 'px,' + (p * -118) + 'px) scale(' + s + ')';
      title.style.opacity = String(1 - p * .55);
      nav.classList.toggle('solid', scroll.scrollTop > 40);
      navTitle.style.opacity = String(p);
      navTitle.style.transform = 'translateY(' + ((1 - p) * 10) + 'px)';
    }
    scroll.addEventListener('scroll', () => {
      const t = performance.now();
      vScroll = (scroll.scrollTop - lastY) / Math.max(1, t - lastT) * 1000;
      lastY = scroll.scrollTop; lastT = t;
      update();
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (scroll.scrollTop > 30 && scroll.scrollTop < MAX * .72) {
          scroll.scrollTo({ top: Math.abs(vScroll) > 420 ? (vScroll > 0 ? MAX : 0) : (scroll.scrollTop > MAX * .36 ? MAX : 0), behavior: 'smooth' });
        }
      }, 130);
    }, { passive: true });
    scroll.addEventListener('pointerdown', e => { if (scroll.scrollTop <= 1) { pulling = true; startY = e.clientY; } });
    scroll.addEventListener('pointermove', e => {
      if (!pulling) return;
      overscroll = Math.max(0, e.clientY - startY);
      img.style.transition = 'none';
      update();
    });
    function end() {
      if (!pulling) return; pulling = false;
      overscroll = 0;
      img.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)';
      update();
      setTimeout(() => { img.style.transition = ''; }, 620);
    }
    scroll.addEventListener('pointerup', end);
    scroll.addEventListener('pointercancel', end);
    update();
  })();

})();
