// scene.js
// The garden behind everything: moon or sun, hills, clipped trees, a hedge and
// big leaves, layered like cut paper. Drawn once per size and theme.

import { random } from './rules.js';

const TAU = Math.PI * 2;
const NAMES = ['sky1', 'sky2', 'moon', 'crater', 'far', 'hill', 'tree', 'bush', 'front', 'vein', 'petal', 'cap', 'stem', 'starlight'];

export function drawScene(canvas, wide, high) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(wide * ratio);
  canvas.height = Math.round(high * ratio);
  const g = canvas.getContext('2d');
  g.scale(ratio, ratio);
  const css = getComputedStyle(document.documentElement);
  const c = Object.fromEntries(NAMES.map((n) => [n, css.getPropertyValue(`--${n}`).trim()]));
  const rnd = random(20261224);
  const u = Math.max(300, Math.min(wide, high, 900)) / 100; // everything grows with the smaller side
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

  const sky = g.createLinearGradient(0, 0, 0, high);
  sky.addColorStop(0, c.sky1);
  sky.addColorStop(1, c.sky2);
  g.fillStyle = sky;
  g.fillRect(0, 0, wide, high);

  if (c.starlight !== 'none') {
    g.fillStyle = c.starlight;
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.2 + rnd() * 0.6;
      const [x, y, r] = [rnd() * wide, rnd() * high * 0.6, (0.12 + rnd() * 0.22) * u];
      if (i % 9) dot(x, y, r);
      else { // a few with four points
        g.beginPath();
        for (let k = 0; k < 8; k++) { const d = k % 2 ? r * 0.6 : r * 3; g.lineTo(x + Math.cos((k / 8) * TAU) * d, y + Math.sin((k / 8) * TAU) * d); }
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  // Moon by night, sun by day, with rings of paper around it.
  // On a narrow screen it keeps to the corner, away from the name.
  const [mx, my, mr] = wide > high ? [wide * 0.84, Math.max(12 * u, high * 0.13), 9 * u] : [wide * 0.93, 4 * u, 7 * u];
  g.fillStyle = c.moon;
  for (const [k, a] of [[2.5, 0.05], [1.9, 0.07], [1.4, 0.1], [1, 1]]) { g.globalAlpha = a; dot(mx, my, mr * k); }
  g.fillStyle = c.crater;
  for (const [dx, dy, r] of [[-0.35, -0.2, 0.2], [0.3, 0.3, 0.26], [0.15, -0.45, 0.12], [-0.25, 0.45, 0.13]]) dot(mx + dx * mr, my + dy * mr, r * mr);

  const ridge = (base, height, waves, shift) => (x) => high * base - Math.sin((x / wide) * waves + shift) * height * u - Math.sin((x / wide) * waves * 2.3 + shift * 2) * height * 0.35 * u;
  const land = (line, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, high);
    for (let x = 0; x <= wide + 8; x += 8) g.lineTo(x, line(x));
    g.lineTo(wide, high);
    g.fill();
  };

  const far = ridge(0.6, 5, 5, 0.6);
  land(far, c.far);
  const hill = ridge(0.7, 6, 4, 2.4);
  // Clipped trees: a ball, a cone, or balls on top of each other.
  g.fillStyle = c.tree;
  const trees = Math.max(4, Math.round(wide / (22 * u)));
  for (let i = 0; i < trees; i++) {
    const x = ((i + 0.2 + rnd() * 0.6) / trees) * wide;
    const y = hill(x) + u;
    const s = (0.8 + rnd() * 0.6) * u;
    g.fillRect(x - 0.5 * s, y - 7 * s, s, 8 * s);
    if (i % 3 === 0) dot(x, y - 9 * s, 4.6 * s);
    else if (i % 3 === 1) { g.beginPath(); g.moveTo(x, y - 21 * s); g.quadraticCurveTo(x + 5 * s, y - 8 * s, x + 4.4 * s, y - 3 * s); g.lineTo(x - 4.4 * s, y - 3 * s); g.quadraticCurveTo(x - 5 * s, y - 8 * s, x, y - 21 * s); g.fill(); } else { dot(x, y - 6.5 * s, 4.4 * s); dot(x, y - 13 * s, 3.2 * s); dot(x, y - 17.8 * s, 2.1 * s); }
  }
  land(hill, c.hill);

  // A hedge of round bushes, with flowers.
  const top = high * 0.86;
  g.fillStyle = c.bush;
  for (let x = -2 * u; x < wide + 6 * u; x += 5 * u) dot(x, top + (rnd() - 0.5) * 3 * u, (4.4 + rnd() * 2) * u);
  g.fillRect(0, top, wide, high - top);
  for (let i = 0; i < wide / (8 * u); i++) {
    const [x, y, s] = [rnd() * wide, top + (rnd() * 9 - 2) * u, (0.5 + rnd() * 0.35) * u];
    g.fillStyle = c.petal;
    for (let k = 0; k < 5; k++) dot(x + Math.cos((k / 5) * TAU) * s, y + Math.sin((k / 5) * TAU) * s, s * 0.72);
    g.fillStyle = c.cap;
    dot(x, y, s * 0.5);
  }

  // Big leaves in the bottom corners, and mushrooms between them.
  const blade = (x, y, long, turn, fat) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillStyle = c.front;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(fat, -long * 0.55, 0, -long);
    g.quadraticCurveTo(-fat, -long * 0.55, 0, 0);
    g.fill();
    g.strokeStyle = c.vein;
    g.lineWidth = 0.35 * u;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -long * 0.08); g.lineTo(0, -long * 0.86);
    for (let k = 0.25; k < 0.75; k += 0.16) {
      g.moveTo(0, -long * k); g.lineTo(fat * 0.3, -long * (k + 0.1));
      g.moveTo(0, -long * k); g.lineTo(-fat * 0.3, -long * (k + 0.1));
    }
    g.stroke();
    g.restore();
  };
  for (const side of [0, 1]) {
    const x = side ? wide : 0;
    const way = side ? -1 : 1;
    for (const [turn, long, fat] of [[1.25, 24, 9], [0.85, 30, 10], [0.42, 33, 10], [0.05, 27, 9]]) blade(x - way * 2 * u, high + 3 * u, long * u, way * turn, fat * u);
  }
  const mushroom = (x, s) => {
    const y = high + 0.5 * u;
    g.fillStyle = c.stem;
    g.beginPath(); g.roundRect(x - 1.1 * s, y - 6 * s, 2.2 * s, 7 * s, s); g.fill();
    g.fillStyle = c.cap;
    g.beginPath(); g.ellipse(x, y - 5.4 * s, 4.4 * s, 4 * s, 0, Math.PI, TAU); g.fill();
    g.fillStyle = c.stem;
    for (const [dx, dy, r] of [[-2.2, 6.6, 0.6], [0.2, 7.9, 0.75], [2.3, 6.8, 0.5]]) dot(x + dx * s, y - dy * s, r * s);
  };
  if (wide > 60 * u) { mushroom(wide * 0.3, 1.1 * u); mushroom(wide * 0.3 + 7 * u, 0.75 * u); mushroom(wide * 0.72, 0.95 * u); }
}
