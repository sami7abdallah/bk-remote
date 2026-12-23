// The BK character: vector of the logo, with live tentacles and eyes.
// Left half of the outline, top -> bottom centre. The right half is its mirror.
const CX = 100.4;
const HALF = [
  [100.4, 27.2],
  [73.3, 27.2], [51.4, 49], [51.4, 76],
  [51.4, 79], [51.4, 82], [51.4, 85],
  [51.4, 97], [49.6, 100], [45.4, 104.8],
  [38.8, 112.3], [33, 119.5], [33, 126.6],
  [33, 135.2], [43, 134.6], [55.2, 134.2],
  [55.5, 138], [54.2, 142], [54.2, 147],
  [54.2, 156.4], [57.4, 161.2], [62, 161.2],
  [68, 161.2], [75, 155.8], [80.3, 151.6],
  [83, 149.4], [84.4, 149.2], [85.2, 152.4],
  [88, 162.4], [94.6, 173], [100.4, 173],
];
const mirror = ([x, y]) => [2 * CX - x, y];
const POINTS = [...HALF, ...HALF.slice(0, -1).reverse().map(mirror)];
const EYES = [[84.2, 91.6], [116.3, 91.6]];
const EYE_R = 9;

export function outline(warp = p => p) {
  const f = p => warp(p).map(n => n.toFixed(2)).join(' ');
  let d = 'M' + f(POINTS[0]);
  for (let i = 1; i < POINTS.length; i += 3) d += 'C' + f(POINTS[i]) + ' ' + f(POINTS[i + 1]) + ' ' + f(POINTS[i + 2]);
  return d + 'Z';
}

// state: idle | listening | thinking | speaking | asleep
export function mountGhost(host) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, parent) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); parent.append(e); return e; };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('aria-hidden', 'true');
  host.append(svg);
  const rings = [0, 1, 2].map(() => el('circle', { cx: CX, cy: 100, r: 70, fill: 'none', stroke: '#fff', 'stroke-width': 1, opacity: 0 }, svg));
  const g = el('g', {}, svg);
  const body = el('path', { d: outline(), fill: '#fff' }, g);
  // The only colours BK has: a red face when it is mad, pink cheeks when it is shy.
  const id = 'mad' + Math.random().toString(36).slice(2, 7), grad = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, el('defs', {}, svg));
  el('stop', { offset: '.35', 'stop-color': '#f0281e' }, grad); el('stop', { offset: '.85', 'stop-color': '#f0281e', 'stop-opacity': 0 }, grad);
  const red = el('path', { fill: `url(#${id})`, opacity: 0 }, g);
  const cheeks = EYES.map(([cx], i) => el('ellipse', { cx: cx + (i ? 13 : -13), cy: 108, rx: 9.5, ry: 6, fill: '#ff4d5e', opacity: 0 }, g));
  // Headset for when music plays, dark with a white edge so it shows on any background.
  const phones = el('g', { opacity: 0 }, g), band = 'M46 82C44 -6 157 -6 155 82';
  el('path', { d: band, fill: 'none', stroke: '#fff', 'stroke-width': 11, 'stroke-linecap': 'round' }, phones); el('path', { d: band, fill: 'none', stroke: '#2b2b2b', 'stroke-width': 7, 'stroke-linecap': 'round' }, phones);
  for (const x of [35, 145.8]) { el('rect', { x, y: 68, width: 20, height: 38, rx: 9, fill: '#2b2b2b', stroke: '#fff', 'stroke-width': 2.4 }, phones); el('rect', { x: x + 6.5, y: 77, width: 7, height: 20, rx: 3.5, fill: '#fff' }, phones); }
  const flower = el('g', { opacity: 0 }, g); // a flower on its head when it is shy
  for (let i = 0; i < 5; i++) { const a = (i * 72 - 90) * Math.PI / 180; el('circle', { cx: (Math.cos(a) * 9.5).toFixed(2), cy: (Math.sin(a) * 9.5).toFixed(2), r: 7.6, fill: '#ff3b57', stroke: '#c81e3a', 'stroke-width': 1 }, flower); }
  el('circle', { cx: 0, cy: 0, r: 5.6, fill: '#ffd34d' }, flower);
  const eyes = EYES.map(([cx, cy]) => el('ellipse', { cx, cy, rx: EYE_R, ry: EYE_R, fill: '#000' }, g));

  const brows = [[70, 74, 93, 83], [130.5, 74, 107.5, 83]].map(([x1, y1, x2, y2]) => el('line', { x1, y1, x2, y2, stroke: '#000', 'stroke-width': 5.5, 'stroke-linecap': 'round', opacity: 0 }, g));

  const zs = [0, 1, 2].map(() => { const z = el('text', { fill: '#fff', 'font-size': 26, 'font-weight': 700, 'font-family': 'Segoe UI, Roboto, sans-serif', opacity: 0 }, svg); z.textContent = 'Z'; return z; });

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const s = { state: 'idle', level: 0, lv: 0, look: [0, 0], cur: [0, 0], amp: 1, speed: 1, phase: 0, feel: '', doze: 0, music: false, groove: 0, wear: 0, beat: 0, mad: 0, shy: 0, lid: [1, 1], face: null, head: [0, 0], open: 1, nextBlink: 2500, blinkAt: -1e4, wide: 1 };
  addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .46), m = Math.hypot(dx, dy) || 1, k = Math.min(1, m / 260);
    s.look = [dx / m * k * 5, dy / m * k * 5];
  });
  const ease = (a, b, k) => a + (b - a) * k;
  let last = performance.now();
  function frame(now) {
    if (!svg.isConnected) return;
    const dt = Math.min(50, now - last); last = now;
    const st = s.state, k = 1 - Math.pow(.004, dt / 1000);
    s.lv = ease(s.lv, s.level, 1 - Math.pow(.00001, dt / 1000));
    s.amp = ease(s.amp, { idle: 1, listening: .6, thinking: 1.7, speaking: 1.2, asleep: .4 }[st] + s.groove * .8, k);
    s.speed = ease(s.speed, { idle: 1, listening: .8, thinking: 2.4, speaking: 1.5, asleep: .4 }[st], k);
    if (!still.matches) s.phase += dt / 1000 * s.speed;
    const t = s.phase;
    const shape = outline(([x, y]) => {
      const w = Math.max(0, (y - 92) / 81), q = w * w;
      return [x + Math.sin(t * 2.1 - y * .055) * 5 * q * s.amp, y + Math.sin(t * 2.6 + x * .11) * 2.6 * q * s.amp + q * s.lv * 7];
    });
    body.setAttribute('d', shape); red.setAttribute('d', shape);
    s.mad = ease(s.mad, s.feel === 'mad' ? 1 : 0, k); s.shy = ease(s.shy, s.feel === 'shy' ? 1 : 0, k);
    red.setAttribute('opacity', s.mad.toFixed(3)); for (const c of cheeks) c.setAttribute('opacity', s.shy.toFixed(3));
    flower.setAttribute('opacity', Math.min(1, s.shy * 1.5).toFixed(3)); flower.setAttribute('transform', `translate(131 37) rotate(${(still.matches ? 0 : Math.sin(s.phase * 1.6) * 8).toFixed(2)}) scale(${(.3 + .8 * s.shy).toFixed(3)})`);
    brows.forEach(b => { b.setAttribute('opacity', s.mad.toFixed(3)); b.setAttribute('transform', `translate(${s.cur[0].toFixed(2)} ${s.cur[1].toFixed(2)})`); });
    cheeks.forEach(c => c.setAttribute('transform', `translate(${s.cur[0].toFixed(2)} ${s.cur[1].toFixed(2)})`));
    // Music: it bounces and sways on every beat, and spins all the way round every sixteen beats.
    s.wear = ease(s.wear, s.music && st !== 'asleep' ? 1 : 0, k); s.groove = ease(s.groove, s.music && ['idle', 'speaking'].includes(st) && !still.matches ? 1 : 0, k); s.beat = s.groove < .01 ? 0 : s.beat + dt / 500;
    const jump = Math.abs(Math.sin(s.beat * Math.PI)) * s.groove, turnAt = Math.max(0, s.beat % 16 - 14) / 2, spin = s.music ? 360 * turnAt * turnAt * (3 - 2 * turnAt) : 0, sway = Math.sin(s.beat * Math.PI) * 13 * s.groove * (1 - Math.sin(turnAt * Math.PI));
    phones.setAttribute('opacity', s.wear.toFixed(3)); phones.setAttribute('transform', `translate(0 ${((s.wear - 1) * 26).toFixed(2)})`);
    const bob = still.matches ? 0 : Math.sin(t * 1.4) * 3 * (1 - s.groove) - jump * 13 + s.groove * 5;
    const sq = 1 + s.lv * .06 + (jump - .5 * s.groove) * .07;
    const turn = s.face && st !== 'asleep' && !still.matches ? s.face : [0, 0]; s.head = s.head.map((v, i) => ease(v, turn[i], k));
    g.setAttribute('transform', `translate(${(CX + s.head[0] * 9).toFixed(2)} ${(100 + bob + s.head[1] * 5).toFixed(2)}) rotate(${(s.head[0] * 9).toFixed(2)} 0 50) rotate(${(sway + spin).toFixed(2)}) scale(${(2 - sq).toFixed(4)} ${sq.toFixed(4)}) translate(${-CX} -100)`);

    let look = s.face ? [s.face[0] * 9, s.face[1] * 6] : s.look;
    if (st === 'thinking') look = [Math.sin(t * 1.1) * 6, -5];
    if (st === 'listening' && !s.face) look = [0, -1];
    s.cur = s.cur.map((v, i) => ease(v, look[i], k * 1.4 > 1 ? 1 : k * 1.4));
    if (now > s.nextBlink) { s.blinkAt = now; s.nextBlink = now + 2200 + Math.random() * 3800; }
    const b = (now - s.blinkAt) / 170, blink = b < 1 ? Math.abs(b * 2 - 1) : 1;
    s.lid = s.lid.map((v, i) => ease(v, s.face?.[2 + i] ?? 1, Math.min(1, dt / 55))); // its eyes close with the person's eyes
    s.open = ease(s.open, st === 'asleep' ? .08 : 1, k);
    s.wide = ease(s.wide, st === 'listening' ? 1.16 : 1, k);
    eyes.forEach((e, i) => {
      e.setAttribute('cx', EYES[i][0] + s.cur[0]); e.setAttribute('cy', EYES[i][1] + s.cur[1]);
      e.setAttribute('rx', EYE_R * s.wide);
      e.setAttribute('ry', Math.max(1.3, EYE_R * s.wide * s.open * s.lid[i] * (st === 'asleep' ? 1 : blink)));
    });
    s.doze = ease(s.doze, st === 'asleep' ? 1 : 0, k); // Zzz drifts up from its head while it sleeps
    zs.forEach((z, i) => {
      const p = still.matches ? .2 + i * .27 : (now / 3600 + i / 3) % 1;
      z.setAttribute('transform', `translate(${(150 + p * 28 + Math.sin(p * 7 + i) * 3).toFixed(1)} ${(80 - p * 40).toFixed(1)}) rotate(${(-10 + p * 18).toFixed(1)}) scale(${(.45 + p * .75).toFixed(3)})`);
      z.setAttribute('opacity', (s.doze * Math.min(1, p * 6, (1 - p) * 3.5)).toFixed(3));
    });
    rings.forEach((r, i) => {
      const on = st === 'listening' && !still.matches, p = (now / 2400 + i / 3) % 1;
      r.setAttribute('r', 74 + p * 24 + s.lv * 6); r.setAttribute('opacity', on ? ((1 - p) * (.12 + s.lv * .7)).toFixed(3) : 0);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  let calm; // a feeling passes after a while
  return { music: on => { s.music = !!on; }, feel: v => { s.feel = v; clearTimeout(calm); if (v) calm = setTimeout(() => { s.feel = ''; }, 14000); }, follow: p => { s.face = p; }, set: v => { s.state = v; host.dataset.state = v; }, level: v => { s.level = Math.max(0, Math.min(1, v)); } };
}
