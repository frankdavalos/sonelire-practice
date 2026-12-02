/* Sonelire's landing page (index.html): entrances, the scroll-linked pieces and the two pictures of the app at work.
   The page reads complete without this script; with it, the html element gets class "js" and landing.css adds the motion.
   Someone who asks their device for reduced motion gets every picture in its final state and no movement.
   The progress picture replays assets/landing/example-checks.json, the Checks the page's screenshots were also made from
   (scripts/capture_landing_screens.py); the keyword pictures are the app's own (sound-pictures.json, First sounds). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const json = url => fetch(url).then(r => { if (!r.ok) throw Error(`${url} returned ${r.status}`); return r.json(); });
  document.documentElement.classList.add('js');

  /* Runs cb once, the first time target is well inside the viewport. */
  function onView(target, cb, threshold = 0.35) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); cb(); } }), { threshold });
    io.observe(target);
  }

  /* Entrances: .reveal elements arrive as they scroll into view. */
  const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }),
    { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  $$('.reveal').forEach(e => reveal.observe(e));
  $$('.draw *').forEach(e => e.setAttribute('pathLength', 1));

  /* Numbers count up when they arrive. */
  $$('[data-count]').forEach(b => {
    const to = +b.dataset.count;
    if (calm) return;
    b.textContent = 0;
    onView(b, () => {
      const t0 = performance.now(), ms = 900 + to * 20;
      (function tick(t) { const p = clamp((t - t0) / ms); b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
    }, 0.6);
  });

  /* ── Progress: letters Correct after each example Check, as the Results tab tells it ── */
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', DAY = 86400000;
  const shortDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  function progressWidget(host, checks) {
    checks = checks.map(c => ({ ...c, label: shortDate(c.date), day: Date.parse(c.date) / DAY, correct: [...c.marks].filter(m => m === 'c').length }));
    const total = LETTERS.length, first = checks[0], last = checks.at(-1);
    const root = el('div', 'pw');
    root.innerHTML = `<div class="pw-head"><div class="pw-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pw-track" cx="50" cy="50" r="44"/><circle class="pw-arc" cx="50" cy="50" r="44" pathLength="1"/></svg>
      <div><b class="pw-num">0</b><span class="pw-of">of ${total}</span></div></div><div><p class="pw-change"></p><p class="pw-counts"></p></div></div>
      <div class="pw-grid" aria-hidden="true"></div>`;
    const grid = $('.pw-grid', root);
    const cells = [...LETTERS].map((l, n) => { const c = el('span', 'pw-cell', l); c.style.setProperty('--n', n); grid.append(c); return c; });

    const W = 320, H = 96, x = d => 26 + (d - first.day) / (last.day - first.day || 1) * (W - 52), y = v => H - 18 - v / total * (H - 34);
    const chart = svg('svg', { class: 'pw-chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Letters correct after each check: ${checks.map(c => c.correct).join(', ')} of ${total}` });
    chart.append(svg('line', { x1: 26, x2: W - 26, y1: y(total), y2: y(total), stroke: '#C3D0DB', 'stroke-dasharray': '3 4' }), svg('line', { x1: 26, x2: W - 26, y1: y(0), y2: y(0), stroke: '#D7E0E8' }));
    const label = (tx, ty, text, anchor = 'middle', cls = '') => { const t = svg('text', { x: tx, y: ty, 'text-anchor': anchor, class: cls }); t.textContent = text; chart.append(t); return t; };
    label(20, y(total) + 3, total, 'end'); label(20, y(0) + 3, 0, 'end');
    const parts = checks.map((c, i) => {
      const prev = checks[i - 1];
      const seg = svg('path', { class: 'pw-seg', pathLength: 1, d: prev ? `M${x(prev.day)},${y(prev.correct)}H${x(c.day)}V${y(c.correct)}` : `M${x(c.day)},${y(c.correct)}h.01` });
      const dot = svg('circle', { class: 'pw-dot', cx: x(c.day), cy: y(c.correct), r: 4.5 });
      chart.append(seg, dot);
      label(x(c.day), H - 4, c.label, c === first ? 'start' : c === last ? 'end' : 'middle');
      return [seg, dot, label(x(c.day), y(c.correct) - 9, c.correct, 'middle', 'pw-val')];
    });
    root.append(chart);

    const steps = el('div', 'pw-steps');
    steps.setAttribute('role', 'group'); steps.setAttribute('aria-label', 'Show the results after each check');
    let timer, shown = 0;
    const buttons = checks.map((c, i) => { const b = el('button', '', `Check ${i + 1} · ${c.label}`); b.type = 'button'; b.addEventListener('click', () => { clearTimeout(timer); show(i); }); steps.append(b); return b; });
    root.append(steps);
    host.append(root);

    const num = $('.pw-num', root), arc = $('.pw-arc', root), change = $('.pw-change', root), counts = $('.pw-counts', root);
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    function show(i) {
      const c = checks[i], prev = checks[i - 1], from = shown, more = prev ? c.correct - prev.correct : 0, need = total - c.correct;
      cells.forEach((cell, n) => {
        const ok = c.marks[n] === 'c', won = ok && prev && prev.marks[n] !== 'c';
        cell.className = 'pw-cell ' + (ok ? 'c' : 'x');
        if (won && !calm) { void cell.offsetWidth; cell.classList.add('win'); }
      });
      arc.style.strokeDashoffset = 1 - c.correct / total;
      parts.forEach((p, n) => p.forEach(e => e.classList.toggle('on', n <= i)));
      buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
      change.textContent = !prev ? `First check · ${c.label}` : more > 0 ? `↗ ${plural(more, 'more letter')} correct · compared with ${prev.label}`
        : more < 0 ? `${plural(-more, 'fewer letter')} correct than ${prev.label}` : `Same as ${prev.label}`;
      counts.textContent = `${need} need${need === 1 ? 's' : ''} practice`;
      shown = c.correct;
      if (calm) { num.textContent = shown; return; }
      const t0 = performance.now();
      (function tick(t) { const p = clamp((t - t0) / 900); num.textContent = Math.round(from + (shown - from) * p); if (p < 1) requestAnimationFrame(tick); })(t0);
    }
    if (calm) return show(checks.length - 1);
    cells.forEach(c => c.classList.add('x'));
    buttons[0].setAttribute('aria-pressed', true);
    onView(root, () => { show(0); let i = 0; (function next() { timer = setTimeout(() => { if (++i < checks.length) { show(i); next(); } }, 2100); })(); });
  }
  const progressHosts = $$('[data-widget=progress]');
  if (progressHosts.length) json('assets/landing/example-checks.json').then(d => progressHosts.forEach(h => progressWidget(h, d.checks)), () => {});

  /* ── Pictures: one letter and its keyword picture at a time, and the Sound levels by name ── */
  function picturesWidget(host, list) {
    const root = el('div', 'pic', `<div class="pic-letter" aria-hidden="true"></div><div class="pic-art"><img alt="" width="768" height="768"><p class="pic-word"></p></div><div class="pic-strip" role="group" aria-label="Choose a letter"></div>`);
    host.append(root);
    const letter = $('.pic-letter', root), img = $('img', root), word = $('.pic-word', root), strip = $('.pic-strip', root);
    const path = p => `assets/sound-pictures/${p.id}.png`;
    let at = Math.max(0, list.findIndex(p => p.letter === 'm')), timer;
    const buttons = list.map((p, i) => { const b = el('button'); b.type = 'button'; b.textContent = p.letter; b.setAttribute('aria-label', `${p.letter} for ${p.word}`); b.addEventListener('click', () => { clearInterval(timer); show(i); }); strip.append(b); return b; });
    function paint(i) {
      const p = list[i];
      letter.textContent = p.letter.toUpperCase() + p.letter;
      img.src = path(p); img.alt = p.subject;
      word.replaceChildren(...p.marked.split(/\[(.+?)\]/).map((part, n) => n % 2 ? Object.assign(document.createElement('b'), { textContent: part }) : part));
      buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
      new Image().src = path(list[(i + 1) % list.length]);
    }
    function show(i) {
      if (i === at) return;
      at = i;
      if (calm) return paint(i);
      root.classList.add('swap');
      setTimeout(() => { paint(i); root.classList.remove('swap'); }, 230);
    }
    paint(at);
    if (!calm) onView(root, () => { timer = setInterval(() => show((at + 1) % list.length), 1900); });
  }
  const pictureHosts = $$('[data-widget=pictures]'), levelLists = $$('[data-levels]');
  if (pictureHosts.length || levelLists.length) json('sound-pictures.json').then(d => {
    pictureHosts.forEach(h => picturesWidget(h, d.pictures.filter(p => p.level === 1)));
    levelLists.forEach(ul => d.levels.forEach((level, i) => {
      const li = el('li', 'reveal');
      li.style.setProperty('--i', i);
      li.append(Object.assign(document.createElement('b'), { textContent: level.name }), Object.assign(document.createElement('span'), { textContent: level.for }));
      ul.append(li);
      reveal.observe(li);
    }));
  }, () => {});

  /* ── The statement lights up word by word; a screen reader gets the sentence whole ── */
  const statements = $$('[data-words]').map(p => {
    const text = p.textContent.trim(), words = text.split(/\s+/);
    const whole = el('span', 'sr-only'); whole.textContent = text;
    const spans = words.map(w => { const s = el('span'); s.textContent = w; s.setAttribute('aria-hidden', 'true'); return s; });
    p.replaceChildren(whole, ...spans.flatMap((s, i) => i ? [' ', s] : [s]));
    return { p, spans };
  });

  /* ── How it works: the pinned iPad shows the step that is crossing the middle of the screen ── */
  $$('[data-story]').forEach(story => {
    const steps = $$('.story-steps li', story), screens = $$('.stack img', story), dots = $$('.story-dots i', story);
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = steps.indexOf(e.target);
      [steps, screens, dots].forEach(group => group.forEach((g, n) => g.classList.toggle('on', n === i)));
    }), { rootMargin: '-50% 0px -50% 0px' });
    steps.forEach(s => io.observe(s));
    steps[0].classList.add('on');
  });

  /* ── Scroll-linked pieces, one frame at a time: the hero iPad grows, the pill appears, the statement lights ── */
  const hero = $('[data-hero]'), pill = $('[data-pill]');
  let queued = false;
  function frame() {
    queued = false;
    const vh = innerHeight;
    if (hero) {
      const r = hero.getBoundingClientRect();
      if (!calm) hero.style.setProperty('--p', clamp((vh - r.top) / (vh * 0.9)).toFixed(3));
      if (pill) pill.classList.toggle('show', r.top < -40);
    }
    for (const { p, spans } of statements) {
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const lit = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.36)) * spans.length;
      spans.forEach((s, i) => s.classList.toggle('lit', i < lit));
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  queue();
})();
