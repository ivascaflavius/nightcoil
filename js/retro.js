// retro.js
// Draws Retro mode: a small one-colour screen made of big dots. The snake
// jumps from square to square on purpose. Nothing here is copied from a real
// device; every picture is made of the dots below.

const DOT = 4; // dots along the side of a square
const TOP = 9; // rows for the score
const EDGE = 2; // the frame round the garden

const FONT = [ // 3 × 5 dots
  ['###', '# #', '# #', '# #', '###'], [' # ', '## ', ' # ', ' # ', '###'], ['###', '  #', '###', '#  ', '###'],
  ['###', '  #', ' ##', '  #', '###'], ['# #', '# #', '###', '  #', '  #'], ['###', '#  ', '###', '  #', '###'],
  ['###', '#  ', '###', '# #', '###'], ['###', '  #', ' # ', ' # ', ' # '], ['###', '# #', '###', '# #', '###'],
  ['###', '# #', '###', '  #', '###'],
];
const CROWN = ['# # #', '#####', '#####', ' ### '];
const FOOD = [' ## ', '#  #', '#  #', ' ## '];

export const dotsFor = ({ w, h }) => ({ wide: w * DOT + EDGE * 2 + 2, high: h * DOT + EDGE * 2 + 2 + TOP });

// Every dark dot as [x, y], for one state. Pure, so it can be tested.
export function picture(state, best, blink = false) {
  const dots = [];
  const { wide, high } = dotsFor(state);
  const put = (x, y) => { if (x >= 0 && y >= 0 && x < wide && y < high) dots.push([x, y]); };
  const stamp = (rows, x, y) => rows.forEach((row, dy) => [...row].forEach((c, dx) => { if (c === '#') put(x + dx, y + dy); }));
  const write = (n, x) => [...String(n).padStart(4, '0')].forEach((d, i) => stamp(FONT[d], x + i * 4, 1));
  write(state.score, 1);
  write(best, wide - 16);
  stamp(CROWN, wide - 23, 1);

  // Solid edges are a full line, open ones a broken line.
  const [x1, y1, x2, y2] = [0, TOP - 1, wide - 1, high - 1];
  const solid = state.edges === 'solid';
  for (let x = x1; x <= x2; x++) if (solid || x % 4 < 2) { put(x, y1); put(x, y2); }
  for (let y = y1 + 1; y < y2; y++) if (solid || (y - y1) % 4 < 2) { put(x1, y); put(x2, y); }

  const [ox, oy] = [EDGE + 1, TOP + EDGE];
  for (const f of state.fruit) stamp(FOOD, ox + f.x * DOT, oy + f.y * DOT);
  if (blink) return dots;

  // Squares of 3 × 3 dots, joined where one leads to the next.
  const { w, h, snake } = state;
  snake.forEach((s, i) => {
    const [x, y] = [ox + s.x * DOT, oy + s.y * DOT];
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        const eye = i === 0 && dx === 1 && dy === 1;
        if (!eye) put(x + dx, y + dy);
      }
    }
    const next = snake[i + 1];
    if (!next) return;
    const step = { x: (next.x - s.x + w) % w, y: (next.y - s.y + h) % h };
    const right = step.x === 1 ? s : step.x === w - 1 ? next : null; // whose right side is joined
    const down = step.y === 1 ? s : step.y === h - 1 ? next : null;
    if (right) for (let k = 0; k < 3; k++) put(ox + right.x * DOT + 3, oy + right.y * DOT + k);
    if (down) for (let k = 0; k < 3; k++) put(ox + down.x * DOT + k, oy + down.y * DOT + 3);
  });
  return dots;
}

export function createRetro(canvas) {
  const ctx = canvas.getContext('2d');
  let size = 1;
  let diedAt = -Infinity;
  let shown = [];

  // Whole pixels per dot, or some dots would be fatter than others.
  function resize(width, height, board) {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const { wide, high } = dotsFor(board);
    size = Math.max(1, Math.floor(Math.min((width * ratio) / wide, (height * ratio) / high)));
    if (canvas.width !== wide * size || canvas.height !== high * size) {
      canvas.width = wide * size;
      canvas.height = high * size;
    }
    canvas.style.width = `${canvas.width / ratio}px`;
    canvas.style.height = `${canvas.height / ratio}px`;
    shown = [];
  }

  function draw(state, best, now) {
    const blink = now - diedAt < 700 && Math.floor((now - diedAt) / 120) % 2 === 0;
    const wanted = [state, best, blink, canvas.width];
    if (wanted.every((v, i) => v === shown[i])) return; // it only changes with a step
    shown = wanted;
    const css = getComputedStyle(document.documentElement);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = css.getPropertyValue('--lcd');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const gap = size > 3 ? Math.max(1, Math.round(size * 0.12)) : 0;
    const dots = picture(state, best, blink);
    ctx.fillStyle = css.getPropertyValue('--lcd-ink');
    ctx.globalAlpha = 0.18; // the faint shadow old screens had
    for (const [x, y] of dots) ctx.fillRect(x * size + size * 0.35, y * size + size * 0.35, size, size);
    ctx.globalAlpha = 1;
    for (const [x, y] of dots) ctx.fillRect(x * size, y * size, size - gap, size - gap);
  }

  return { resize, draw, died: (now) => { diedAt = now; }, busy: (now) => now - diedAt < 750 };
}
