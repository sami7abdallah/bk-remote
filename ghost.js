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
  const eyes = EYES.map(([cx, cy]) => el('ellipse', { cx, cy, rx: EYE_R, ry: EYE_R, fill: '#000' }, g));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const s = { state: 'idle', level: 0, lv: 0, look: [0, 0], cur: [0, 0], amp: 1, speed: 1, phase: 0, open: 1, nextBlink: 2500, blinkAt: -1e4, wide: 1 };
  addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .46), m = Math.hypot(dx, dy) || 1, k = Math.min(1, m / 260);
    s.look = [dx / m * k * 5, dy / m * k * 5];
  });
  const ease = (a, b, k) => a + (b - a) * k;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    const st = s.state, k = 1 - Math.pow(.004, dt / 1000);
    s.lv = ease(s.lv, s.level, 1 - Math.pow(.00001, dt / 1000));
    s.amp = ease(s.amp, { idle: 1, listening: .6, thinking: 1.7, speaking: 1.2, asleep: .4 }[st], k);
    s.speed = ease(s.speed, { idle: 1, listening: .8, thinking: 2.4, speaking: 1.5, asleep: .4 }[st], k);
    if (!still.matches) s.phase += dt / 1000 * s.speed;
    const t = s.phase;
    body.setAttribute('d', outline(([x, y]) => {
      const w = Math.max(0, (y - 92) / 81), q = w * w;
      return [x + Math.sin(t * 2.1 - y * .055) * 5 * q * s.amp, y + Math.sin(t * 2.6 + x * .11) * 2.6 * q * s.amp + q * s.lv * 7];
    }));
    const bob = still.matches ? 0 : Math.sin(t * 1.4) * 3;
    const sq = 1 + s.lv * .06;
    g.setAttribute('transform', `translate(${CX} ${100 + bob}) scale(${(2 - sq).toFixed(4)} ${sq.toFixed(4)}) translate(${-CX} -100)`);

    let look = s.look;
    if (st === 'thinking') look = [Math.sin(t * 1.1) * 6, -5];
    if (st === 'listening') look = [0, -1];
    s.cur = s.cur.map((v, i) => ease(v, look[i], k * 1.4 > 1 ? 1 : k * 1.4));
    if (now > s.nextBlink) { s.blinkAt = now; s.nextBlink = now + 2200 + Math.random() * 3800; }
    const b = (now - s.blinkAt) / 170, blink = b < 1 ? Math.abs(b * 2 - 1) : 1;
    s.open = ease(s.open, st === 'asleep' ? .08 : 1, k);
    s.wide = ease(s.wide, st === 'listening' ? 1.16 : 1, k);
    eyes.forEach((e, i) => {
      e.setAttribute('cx', EYES[i][0] + s.cur[0]); e.setAttribute('cy', EYES[i][1] + s.cur[1]);
      e.setAttribute('rx', EYE_R * s.wide);
      e.setAttribute('ry', Math.max(.8, EYE_R * s.wide * s.open * (st === 'asleep' ? 1 : blink)));
    });
    rings.forEach((r, i) => {
      const on = st === 'listening' && !still.matches, p = (now / 2400 + i / 3) % 1;
      r.setAttribute('r', 74 + p * 24 + s.lv * 6); r.setAttribute('opacity', on ? ((1 - p) * (.12 + s.lv * .7)).toFixed(3) : 0);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { set: v => { s.state = v; host.dataset.state = v; }, level: v => { s.level = Math.max(0, Math.min(1, v)); } };
}
