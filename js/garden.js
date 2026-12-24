// garden.js
// Draws the garden: lawn, hedges, fruit, snake and sparks. It only reads the
// game's state; colours come from the page's CSS variables.

import { DIRS, hash, random } from './rules.js';

const COLOURS = ['lawn', 'lawn2', 'edge', 'hedge', 'hedge2', 'shade', 'blossom', 'snake', 'snake2', 'belly', 'eye', 'apple', 'star', 'grapes', 'leaf', 'fly', 'ink'];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;

export function readColours() {
  const css = getComputedStyle(document.documentElement);
  return Object.fromEntries(COLOURS.map((name) => [name, css.getPropertyValue(`--${name}`).trim()]));
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

function leaf(ctx, x, y, r, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(r * 0.5, -r * 0.5, r, 0);
  ctx.quadraticCurveTo(r * 0.5, r * 0.5, 0, 0);
  ctx.fill();
  ctx.restore();
}

// Each fruit has its own outline, so colour is never the only difference.
export function drawFruit(ctx, type, x, y, r, c) {
  const shine = 'rgb(255 255 255 / .45)';
  if (type === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const d = i % 2 ? r * 0.52 : r * 1.05;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = c.star;
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.28;
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = shine;
    circle(ctx, x - r * 0.2, y - r * 0.25, r * 0.17);
  } else if (type === 'grapes') {
    ctx.fillStyle = c.leaf;
    leaf(ctx, x, y - r * 0.6, r * 0.85, -0.5);
    for (const [dx, dy] of [[-0.55, -0.35], [0, -0.42], [0.55, -0.35], [-0.29, 0.13], [0.29, 0.13], [0, 0.62]]) {
      ctx.fillStyle = c.grapes;
      circle(ctx, x + dx * r, y + dy * r, r * 0.37);
      ctx.fillStyle = shine;
      circle(ctx, x + dx * r - r * 0.1, y + dy * r - r * 0.12, r * 0.09);
    }
  } else {
    ctx.fillStyle = c.apple;
    circle(ctx, x - r * 0.3, y + r * 0.08, r * 0.68);
    circle(ctx, x + r * 0.3, y + r * 0.08, r * 0.68);
    circle(ctx, x, y + r * 0.3, r * 0.68);
    ctx.fillStyle = c.leaf;
    leaf(ctx, x, y - r * 0.5, r * 0.75, -0.6);
    ctx.fillStyle = shine;
    circle(ctx, x - r * 0.42, y - r * 0.15, r * 0.17);
  }
}

export function createGarden(canvas) {
  const ctx = canvas.getContext('2d');
  let c = readColours();
  let ground = null; // lawn and hedges, drawn once
  let groundFor = [];
  let cell = 0; // in canvas pixels
  let frame = 0; // the border around the squares
  let sparks = [];
  let flies = [];

  // Squares of a whole number of pixels, or the lawn shows seams.
  function resize(width, height, { w, h }, most = Infinity) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const next = Math.max(4, Math.floor(Math.min((width * ratio) / (w + 1), (height * ratio) / (h + 1), most * ratio)));
    const border = Math.floor(next / 2);
    const wide = next * w + border * 2;
    const high = next * h + border * 2;
    if (canvas.width === wide && canvas.height === high && cell === next) return;
    cell = next;
    frame = border;
    canvas.width = wide;
    canvas.height = high;
    canvas.style.width = `${wide / ratio}px`;
    canvas.style.height = `${high / ratio}px`;
    ground = null;
  }

  function recolour() { c = readColours(); ground = null; }

  function bushes(g, list, seed) { // list of centres, in squares
    const rnd = random(seed);
    g.fillStyle = c.shade;
    for (const [x, y] of list) circle(g, x * cell, (y + 0.14) * cell, cell * 0.56);
    g.fillStyle = c.hedge;
    for (const [x, y] of list) {
      g.beginPath();
      g.roundRect((x - 0.5) * cell, (y - 0.5) * cell, cell, cell, cell * 0.3);
      g.fill();
    }
    for (const [x, y] of list) {
      g.fillStyle = c.hedge2;
      for (let i = 0; i < 5; i++) circle(g, (x + (rnd() - 0.5) * 0.7) * cell, (y + (rnd() - 0.5) * 0.7) * cell, cell * (0.07 + rnd() * 0.09));
      if (rnd() < 0.22) {
        g.fillStyle = c.blossom;
        const [bx, by] = [x + (rnd() - 0.5) * 0.4, y + (rnd() - 0.5) * 0.4];
        for (let i = 0; i < 5; i++) circle(g, (bx + Math.cos((i / 5) * TAU) * 0.1) * cell, (by + Math.sin((i / 5) * TAU) * 0.1) * cell, cell * 0.075);
      }
    }
  }

  function drawGround({ w, h, walls, edges }) {
    ground = document.createElement('canvas');
    ground.width = canvas.width;
    ground.height = canvas.height;
    const g = ground.getContext('2d');
    g.beginPath();
    g.roundRect(frame * 0.3, frame * 0.3, ground.width - frame * 0.6, ground.height - frame * 0.6, cell * 0.7);
    g.fillStyle = c.lawn;
    g.fill();
    g.translate(frame, frame);
    g.fillStyle = c.lawn2;
    for (let y = 0; y < h; y++) for (let x = y % 2; x < w; x += 2) g.fillRect(x * cell, y * cell, cell, cell);
    // A few blades of grass, so the lawn isn't a chessboard.
    const rnd = random(hash('grass', w, h));
    g.strokeStyle = c.edge;
    g.lineWidth = Math.max(1, cell * 0.06);
    g.lineCap = 'round';
    g.globalAlpha = 0.5;
    for (let i = 0; i < (w * h) / 9; i++) {
      const [x, y] = [rnd() * w * cell, rnd() * h * cell];
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - cell * 0.09, y - cell * 0.2);
      g.moveTo(x + cell * 0.1, y); g.lineTo(x + cell * 0.17, y - cell * 0.16);
      g.stroke();
    }
    // Clover and fallen petals, faint, so nobody mistakes them for fruit.
    for (let i = 0; i < (w * h) / 26; i++) {
      const [x, y, s, a] = [rnd() * w * cell, rnd() * h * cell, cell * (0.07 + rnd() * 0.04), rnd() * TAU];
      g.globalAlpha = i % 4 ? 0.45 : 0.3;
      g.fillStyle = i % 4 ? c.edge : c.blossom;
      for (let k = 0; k < (i % 4 ? 3 : 5); k++) { const b = a + (k / (i % 4 ? 3 : 5)) * TAU; circle(g, x + Math.cos(b) * s, y + Math.sin(b) * s, s * 0.8); }
    }
    g.globalAlpha = 1;
    if (edges === 'solid') {
      // Half of each bush lies past the edge, so no playable square is covered.
      const ring = [];
      for (let x = -0.25; x <= w + 0.25; x += 0.5) ring.push([x, -0.25], [x, h + 0.25]);
      for (let y = 0.25; y < h + 0.25; y += 0.5) ring.push([-0.25, y], [w + 0.25, y]);
      g.fillStyle = c.hedge;
      for (const [x, y] of ring) circle(g, x * cell, y * cell, cell * 0.27);
      const light = random(3);
      g.fillStyle = c.hedge2;
      for (const [x, y] of ring) circle(g, (x + (light() - 0.5) * 0.25) * cell, (y + (light() - 0.5) * 0.25) * cell, cell * 0.08);
    } else {
      // Pebbles with gaps between them: there's room to slip through.
      const pebble = random(9);
      const row = (long, place) => {
        for (let i = 0.5; i < long; i += 0.5) {
          const [x, y] = place(i);
          g.fillStyle = pebble() < 0.3 ? c.hedge2 : c.edge;
          g.beginPath();
          g.ellipse(x * cell, y * cell, cell * (0.1 + pebble() * 0.05), cell * (0.08 + pebble() * 0.03), pebble() * TAU, 0, TAU);
          g.fill();
        }
      };
      row(w, (i) => [i, -0.18]); row(w, (i) => [i, h + 0.18]); row(h, (i) => [-0.18, i]); row(h, (i) => [w + 0.18, i]);
    }
    bushes(g, walls.map(({ x, y }) => [x + 0.5, y + 0.5]), hash('bush', walls.length));
  }

  // The snake as one line that doesn't jump at open edges, from the head back,
  // t of the way through the current step.
  function spine(state, t) {
    const { snake, left, w, h } = state;
    const line = [];
    let [ox, oy] = [0, 0];
    let last = null;
    for (const s of left ? [...snake, left] : snake) {
      if (last) {
        if (s.x - last.x > 1) ox -= w; else if (last.x - s.x > 1) ox += w;
        if (s.y - last.y > 1) oy -= h; else if (last.y - s.y > 1) oy += h;
      }
      line.push({ x: s.x + ox + 0.5, y: s.y + oy + 0.5 });
      last = s;
    }
    const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    const moved = state.time > 0 && line.length > 1 && state.status !== 'ready';
    if (left) {
      const tail = line.pop();
      line.push(mix(tail, line.at(-1), t));
    }
    if (moved) line[0] = mix(line[1], line[0], t);
    return line;
  }

  // The spine with rounded turns, as many close points, each with its
  // distance from the head.
  function curve(line) {
    const points = [{ ...line[0], d: 0 }];
    const add = (x, y) => { const p = points.at(-1); const far = Math.hypot(x - p.x, y - p.y); if (far > 0.001) points.push({ x, y, d: p.d + far }); };
    const half = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const straight = (a, b) => { for (let k = 1; k <= 3; k++) add(a.x + ((b.x - a.x) * k) / 3, a.y + ((b.y - a.y) * k) / 3); };
    let from = line[0];
    for (let i = 1; i < line.length - 1; i++) {
      const [a, p, b] = [half(line[i - 1], line[i]), line[i], half(line[i], line[i + 1])];
      straight(from, a);
      for (let k = 1; k <= 6; k++) {
        const m = k / 6;
        add((1 - m) ** 2 * a.x + 2 * m * (1 - m) * p.x + m * m * b.x, (1 - m) ** 2 * a.y + 2 * m * (1 - m) * p.y + m * m * b.y);
      }
      from = b;
    }
    straight(from, line.at(-1));
    return points;
  }

  function drawSnake(state, t, now) {
    const line = spine(state, t);
    const points = curve(line);
    const { w, h } = state;
    const total = points.at(-1).d;
    const slim = Math.min(4.5, total); // how long the tail narrows
    const width = (d) => 0.76 - 0.44 * Math.max(0, 1 - (total - d) / slim);
    const dead = state.status === 'over' && state.cause !== 'time' && state.cause !== 'full';
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    // Once for every side of the garden it's on. A part shows on the far side
    // only while it's really crossing: just lying along the edge isn't enough.
    for (let ky = Math.floor((Math.min(...ys) - 0.49) / h); ky <= Math.floor((Math.max(...ys) + 0.49) / h); ky++) {
      for (let kx = Math.floor((Math.min(...xs) - 0.49) / w); kx <= Math.floor((Math.max(...xs) + 0.49) / w); kx++) {
        const here = (p) => p.x - kx * w > -0.49 && p.x - kx * w < w + 0.49 && p.y - ky * h > -0.49 && p.y - ky * h < h + 0.49;
        const parts = [];
        for (let i = 1; i < points.length; i++) if (here(points[i - 1]) || here(points[i])) parts.push([points[i - 1], points[i]]);
        if (!parts.length) continue;
        ctx.save();
        ctx.translate(-kx * w * cell, -ky * h * cell);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const pass = (colour, extra, dy = 0) => {
          ctx.strokeStyle = colour;
          let end = null;
          ctx.lineWidth = (0.76 + extra) * cell;
          ctx.beginPath();
          for (const [p, q] of parts) { // the even part in one line, the tail little by little
            if (q.d > total - slim) break;
            if (p !== end) ctx.moveTo(p.x * cell, (p.y + dy) * cell);
            ctx.lineTo(q.x * cell, (q.y + dy) * cell);
            end = q;
          }
          ctx.stroke();
          for (const [p, q] of parts) {
            if (q.d <= total - slim) continue;
            ctx.lineWidth = Math.max(1, (width((p.d + q.d) / 2) + extra) * cell);
            ctx.beginPath();
            ctx.moveTo(p.x * cell, (p.y + dy) * cell);
            ctx.lineTo(q.x * cell, (q.y + dy) * cell);
            ctx.stroke();
          }
        };
        pass(c.shade, 0.04, 0.13);
        pass(c.snake2, 0.06);
        pass(c.snake, -0.1);
        // Diamonds down its back, which travel along with it.
        let next = 0.95;
        for (let i = 1; i < points.length; i++) {
          const [p, q] = [points[i - 1], points[i]];
          while (next <= q.d && next < total - 0.5) {
            const m = (next - p.d) / (q.d - p.d);
            const at = { x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m };
            if (here(at)) {
              const [long, side] = [width(next) * 0.36, width(next) * 0.27];
              ctx.save();
              ctx.translate(at.x * cell, at.y * cell);
              ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
              for (const [colour, k] of [[c.snake2, 1], [c.belly, 0.5]]) {
                ctx.fillStyle = colour;
                ctx.beginPath();
                ctx.moveTo(long * k * cell, 0); ctx.lineTo(0, side * k * cell); ctx.lineTo(-long * k * cell, 0); ctx.lineTo(0, -side * k * cell);
                ctx.fill();
              }
              ctx.restore();
            }
            next += 0.75;
          }
        }
        if (here(line[0])) drawHead(state, line, t, dead, now);
        ctx.restore();
      }
    }
  }

  function drawHead(state, line, t, dead, now) {
    const at = line[0];
    const to = Math.atan2(DIRS[state.dir].y, DIRS[state.dir].x);
    let angle = to;
    if (line.length > 2 && state.status === 'playing') { // turns its head over the first part of a step
      const was = Math.atan2(line[1].y - line[2].y, line[1].x - line[2].x);
      const turn = Math.atan2(Math.sin(to - was), Math.cos(to - was));
      if (Math.abs(turn) < 2) angle = was + turn * Math.min(1, t * 2.5);
    }
    // It keeps an eye on the nearest fruit.
    let look = { x: 0.055, y: 0 };
    let nearest = Infinity;
    for (const f of state.fruit) {
      const [dx, dy] = [f.x + 0.5 - at.x, f.y + 0.5 - at.y];
      const far = Math.hypot(dx, dy);
      if (far < nearest && far > 0.3) { nearest = far; const a = Math.atan2(dy, dx) - angle; look = { x: Math.cos(a) * 0.06, y: Math.sin(a) * 0.06 }; }
    }
    ctx.save();
    ctx.translate(at.x * cell, at.y * cell);
    ctx.rotate(angle);
    ctx.scale(cell, cell);
    if (!dead && now % 2600 < 420) { // a flick of the tongue
      ctx.strokeStyle = c.apple;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.moveTo(0.4, 0); ctx.lineTo(0.66, 0); ctx.lineTo(0.78, -0.1);
      ctx.moveTo(0.66, 0); ctx.lineTo(0.78, 0.1);
      ctx.stroke();
    }
    // Broad cheeks and a narrower nose.
    for (const [colour, k] of [[c.snake2, 1], [c.snake, 0.85]]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(-0.44 * k, 0);
      ctx.bezierCurveTo(-0.46 * k, -0.5 * k, 0.16 * k, -0.62 * k, 0.44 * k, -0.28 * k);
      ctx.bezierCurveTo(0.6 * k, -0.12 * k, 0.6 * k, 0.12 * k, 0.44 * k, 0.28 * k);
      ctx.bezierCurveTo(0.16 * k, 0.62 * k, -0.46 * k, 0.5 * k, -0.44 * k, 0);
      ctx.fill();
    }
    ctx.fillStyle = c.snake2;
    for (const side of [-1, 1]) circle(ctx, 0.41, side * 0.08, 0.026);
    ctx.fillStyle = c.belly;
    ctx.beginPath();
    ctx.moveTo(-0.08, 0); ctx.lineTo(-0.2, 0.1); ctx.lineTo(-0.32, 0); ctx.lineTo(-0.2, -0.1);
    ctx.fill();
    const asleep = now % 3700 < 130;
    for (const side of [-1, 1]) {
      const y = side * 0.24;
      if (dead) {
        ctx.strokeStyle = c.eye;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(0.02, y - 0.09); ctx.lineTo(0.2, y + 0.09);
        ctx.moveTo(0.2, y - 0.09); ctx.lineTo(0.02, y + 0.09);
        ctx.stroke();
      } else if (asleep) {
        ctx.strokeStyle = c.snake2;
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.moveTo(0.1, y - 0.12); ctx.lineTo(0.1, y + 0.12);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fff';
        circle(ctx, 0.1, y, 0.165);
        ctx.fillStyle = c.eye;
        circle(ctx, 0.1 + look.x, y + look.y, 0.095);
        ctx.fillStyle = '#fff';
        circle(ctx, 0.13 + look.x, y + look.y - 0.03, 0.03);
      }
    }
    ctx.restore();
  }

  function glow(x, y, r, colour, strength) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, colour);
    light.addColorStop(1, 'transparent');
    ctx.globalAlpha = strength;
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  function drawFlies({ w, h }, now) {
    if (c.fly === 'none' || calm.matches) return;
    if (!flies.length) {
      const rnd = random(11);
      flies = Array.from({ length: 9 }, () => ({ x: rnd(), y: rnd(), a: rnd() * TAU, s: 0.5 + rnd() }));
    }
    for (const f of flies) {
      const k = now / 1000;
      const x = (f.x + Math.sin(k * 0.13 * f.s + f.a) * 0.12) * w * cell;
      const y = (f.y + Math.cos(k * 0.17 * f.s + f.a * 2) * 0.12) * h * cell;
      glow(x, y, cell * 0.8, c.fly, 0.32 * Math.max(0, Math.sin(k * f.s + f.a)));
    }
  }

  function drawSparks(now) {
    sparks = sparks.filter((s) => now - s.at < s.long);
    for (const s of sparks) {
      const k = Math.max(0, now - s.at) / s.long;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = s.colour;
      if (s.text) {
        ctx.font = `600 ${cell * 0.95}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = c.lawn;
        ctx.lineWidth = cell * 0.22;
        ctx.lineJoin = 'round';
        const y = (s.y - (calm.matches ? 0.8 : 0.5 + k)) * cell;
        ctx.strokeText(s.text, s.x * cell, y);
        ctx.fillText(s.text, s.x * cell, y);
      } else circle(ctx, (s.x + s.vx * k) * cell, (s.y + s.vy * k + k * k) * cell, cell * 0.13 * (1 - k * 0.6));
    }
    ctx.globalAlpha = 1;
  }

  function burst({ x, y }, colour, now, text, count = 9) {
    if (!calm.matches) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + 0.3;
        sparks.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * 1.7, vy: Math.sin(a) * 1.7, colour, at: now, long: 480 });
      }
    }
    if (text) sparks.push({ x: x + 0.5, y: y + 0.5, text, colour: c.ink, at: now, long: 800 });
  }

  // Sounds and sparks both follow what the last step did.
  function react(events, state, now) {
    for (const e of events) {
      if (e.type === 'eat') burst(e, c[e.fruit], now, `+${e.points}`);
      if (e.type === 'over' && e.cause !== 'time' && e.cause !== 'full') burst(state.snake[0], c.apple, now, '', 14);
    }
  }

  function draw(state, t, now) {
    const key = [state.walls, state.edges, state.w, state.h];
    if (!ground || key.some((v, i) => v !== groundFor[i])) { drawGround(state); groundFor = key; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(ground, 0, 0);
    if (state.slowLeft > 0) { // the whole lawn turns violet
      ctx.fillStyle = c.grapes;
      ctx.globalAlpha = 0.16 * Math.min(1, state.slowLeft / 6);
      ctx.beginPath();
      ctx.roundRect(frame * 0.3, frame * 0.3, canvas.width - frame * 0.6, canvas.height - frame * 0.6, cell * 0.7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(frame, frame);
    ctx.beginPath();
    ctx.rect(-frame * 0.1, -frame * 0.1, state.w * cell + frame * 0.2, state.h * cell + frame * 0.2);
    ctx.clip();
    for (const f of state.fruit) {
      const [x, y] = [(f.x + 0.5) * cell, (f.y + 0.5) * cell];
      const beat = calm.matches ? 1 : 1 + Math.sin(now / 260 + f.x) * 0.05;
      const fading = f.left < 14 ? 0.45 + 0.55 * (f.left / 14) : 1; // about to wither
      glow(x, y, cell * 1.35, c[f.type], c.fly === 'none' ? 0.16 : 0.42);
      drawFruit(ctx, f.type, x, y, cell * 0.42 * beat * fading, c);
    }
    drawSnake(state, t, now);
    drawFlies(state, now);
    drawSparks(now);
    ctx.restore();
  }

  return { resize, recolour, draw, react, busy: () => sparks.length > 0, reset: () => { sparks = []; } };
}
