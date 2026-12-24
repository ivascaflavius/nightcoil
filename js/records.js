// records.js
// Best scores and totals. Pure: loading and saving is up to settings.js.

export const EMPTY = { games: 0, fruit: 0, longestTime: 0, longestSnake: 0, best: {}, days: {} };
const KEEP_DAYS = 60;

const number = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const numbers = (v) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).map(([k, n]) => [k, number(n)]).filter(([, n]) => n));

// Speed and edges change how hard it is, so each choice has a best of its own.
// Retro's levels share one: a slower level already earns less.
export const bestKey = ({ mode, speed, edges }) => {
  if (mode === 'rush') return 'rush';
  return mode === 'retro' ? `retro.${edges}` : `${mode}.${speed}.${edges}`;
};

export const bestFor = (records, game) => (game.mode === 'daily' ? records.days[game.day]?.best : records.best[bestKey(game)]) || 0;

// Checked as if a stranger wrote it: storage can be damaged or edited.
export function cleanRecords(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  const days = Object.entries(s.days && typeof s.days === 'object' ? s.days : {})
    .filter(([day, d]) => isDay(day) && d && typeof d === 'object')
    .map(([day, d]) => [day, { best: number(d.best), tries: number(d.tries) }]);
  return {
    games: number(s.games), fruit: number(s.fruit), longestTime: number(s.longestTime), longestSnake: number(s.longestSnake),
    best: numbers(s.best), days: Object.fromEntries(days),
  };
}

// What the first version of the game saved, one key per number.
export function fromOldGame(get) {
  const old = (key) => number(parseInt(get(key), 10));
  const best = old('snakeHighScore');
  return { ...EMPTY, games: old('gamesPlayed'), fruit: old('totalApplesEaten'), longestTime: old('bestTime'), best: best ? { 'classic.normal.open': best } : {} };
}

export function addGame(records, game) {
  const before = bestFor(records, game);
  const isBest = game.score > before;
  const next = {
    ...records,
    games: records.games + 1,
    fruit: records.fruit + game.eaten,
    longestTime: Math.max(records.longestTime, Math.floor(game.time / 1000)),
    longestSnake: Math.max(records.longestSnake, game.longest),
  };
  if (game.mode === 'daily') {
    const day = { best: Math.max(before, game.score), tries: (records.days[game.day]?.tries || 0) + 1 };
    next.days = Object.fromEntries(Object.entries({ ...records.days, [game.day]: day }).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, KEEP_DAYS));
    if (!next.days[game.day]) next.days[game.day] = day; // an old day, opened from a link
  } else if (isBest) next.best = { ...records.best, [bestKey(game)]: game.score };
  return { records: next, isBest };
}

// ---- Days and links ----

const pad = (n) => String(n).padStart(2, '0');
export const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function isDay(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d;
}

// "#daily-2026-12-24" or "#maze-k3x9-normal-open", so a friend gets the same garden.
export function toLink({ mode, day, seed, speed, edges }) {
  if (mode === 'daily') return `#daily-${day}`;
  return mode === 'maze' ? `#maze-${seed.toString(36)}-${speed}-${edges}` : '';
}

export function fromLink(text) {
  const daily = /^#daily-(.+)$/.exec(text);
  if (daily) return isDay(daily[1]) ? { mode: 'daily', day: daily[1] } : null;
  const maze = /^#maze-([0-9a-z]{1,7})-(relaxed|normal|fast)-(open|solid)$/.exec(text);
  return maze ? { mode: 'maze', seed: parseInt(maze[1], 36) >>> 0, speed: maze[2], edges: maze[3] } : null;
}
