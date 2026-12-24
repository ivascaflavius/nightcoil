// rules.js
// The whole game, with no screen, clock or Math.random(): reduce(state, action)
// returns the next state. The same seed and the same turns always give the same
// game, which is what makes the daily garden equal for everyone.

export const MODES = ['classic', 'daily', 'rush', 'maze', 'retro'];
export const SPEEDS = ['relaxed', 'normal', 'fast'];
export const EDGES = ['open', 'solid'];
export const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export const SIZE = 20;
export const RETRO = { w: 22, h: 13, levels: 9 }; // its own garden, wider than tall
export const RUSH_MS = 90000;
export const MAZE_FRUIT = 6; // fruit to eat before the next maze
export const MAX_COMBO = 5;
// Counted in steps, not seconds, so they're as hard at every speed.
export const COMBO_STEPS = 24;
export const SLOW_STEPS = 32;
export const FRUIT = {
  apple: { points: 1, stays: Infinity },
  star: { points: 3, stays: 42 },
  grapes: { points: 2, stays: 60 },
};

// Milliseconds per step: at the start, less per fruit, and never below.
const PACE = {
  relaxed: { start: 200, less: 2, least: 120 },
  normal: { start: 155, less: 2.5, least: 75 },
  fast: { start: 115, less: 2, least: 55 },
};
const RUSH_PACE = 115;
const RETRO_PACE = [320, 270, 230, 195, 165, 140, 118, 98, 80]; // by level, and it never changes during a game
const SLOWDOWN = 1.6;

// ---- Chance, from a seed ----

export function hash(...parts) {
  let h = 2166136261;
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

export function random(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- The board ----

const same = (a, b) => a.x === b.x && a.y === b.y;
const has = (cells, cell) => cells.some((c) => same(c, cell));

// The next square in a direction, or null past a solid edge.
export function ahead({ w, h, edges }, cell, dir) {
  const x = cell.x + DIRS[dir].x;
  const y = cell.y + DIRS[dir].y;
  if (x >= 0 && y >= 0 && x < w && y < h) return { x, y };
  return edges === 'solid' ? null : { x: (x + w) % w, y: (y + h) % h };
}

// Every free square has two ways out, and all of them connect. So no fruit can
// land in a trap.
export function isFair(board) {
  const { w, h, walls } = board;
  const blocked = new Set(walls.map((c) => c.y * w + c.x));
  const exits = (cell) => Object.keys(DIRS).map((d) => ahead(board, cell, d)).filter((c) => c && !blocked.has(c.y * w + c.x));
  let first = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (blocked.has(y * w + x)) continue;
      first ??= { x, y };
      if (exits({ x, y }).length < 2) return false;
    }
  }
  const seen = new Set([first.y * w + first.x]);
  const queue = [first];
  while (queue.length) {
    for (const c of exits(queue.pop())) {
      const id = c.y * w + c.x;
      if (!seen.has(id)) { seen.add(id); queue.push(c); }
    }
  }
  return seen.size === w * h - blocked.size;
}

// Hedges in pairs, each the other turned half way round, which looks planted
// rather than spilled.
export function plantWalls({ w, h, edges }, seed, pairs) {
  const rnd = random(seed);
  const pick = (n) => Math.floor(rnd() * n);
  let walls = [];
  for (let tries = 0, planted = 0; planted < pairs && tries < 200; tries++) {
    const long = 3 + pick(4);
    const across = rnd() < 0.5;
    const from = { x: pick(w), y: pick(h) };
    const bend = rnd() < 0.4 ? 1 + pick(2) : 0;
    const cells = [];
    for (let i = 0; i < long; i++) cells.push(across ? { x: from.x + i, y: from.y } : { x: from.x, y: from.y + i });
    for (let i = 1; i <= bend; i++) cells.push(across ? { x: from.x, y: from.y + i } : { x: from.x + i, y: from.y });
    const pair = [...cells, ...cells.map((c) => ({ x: w - 1 - c.x, y: h - 1 - c.y }))];
    const row = Math.floor(h / 2);
    const fits = pair.every((c) => c.x >= 0 && c.y >= 0 && c.x < w && c.y < h && !has(walls, c)
      && !(c.y === row && c.x < Math.min(w, 14))); // the way ahead of the start stays clear
    const next = [...walls, ...pair.filter((c, i) => pair.findIndex((o) => same(o, c)) === i)];
    if (!fits || !isFair({ w, h, edges, walls: next })) continue;
    walls = next;
    planted++;
  }
  return walls;
}

// ---- Fruit ----

function freeSquare(state, seed) {
  const taken = new Set([...state.snake, ...state.walls, ...state.fruit].map((c) => c.y * state.w + c.x));
  if (taken.size >= state.w * state.h) return null;
  const rnd = random(seed);
  // Guess first: the nth fruit then lands in the same place for everyone,
  // unless somebody's snake happens to lie there.
  for (let i = 0; i < 40; i++) {
    const cell = { x: Math.floor(rnd() * state.w), y: Math.floor(rnd() * state.h) };
    if (!taken.has(cell.y * state.w + cell.x)) return cell;
  }
  const free = [];
  for (let id = 0; id < state.w * state.h; id++) if (!taken.has(id)) free.push(id);
  const id = free[Math.floor(rnd() * free.length)];
  return { x: id % state.w, y: Math.floor(id / state.w) };
}

function addFruit(state, type, number) {
  const cell = freeSquare(state, hash(state.seed, state.level, type, number));
  return cell ? { ...state, fruit: [...state.fruit, { ...cell, type, left: FRUIT[type].stays }] } : state;
}

const applesWanted = (mode) => (mode === 'rush' ? 3 : 1);

function growApples(state) {
  let next = state;
  while (next.fruit.filter((f) => f.type === 'apple').length < applesWanted(state.mode)) {
    const more = addFruit(next, 'apple', next.apples);
    if (more === next) break; // no room left
    next = { ...more, apples: next.apples + 1 };
  }
  return next;
}

// ---- Starting ----

const startSnake = (h) => [6, 5, 4].map((x) => ({ x, y: Math.floor(h / 2) }));

export function dailyBoard(day) {
  const seed = hash('daily', day);
  const rnd = random(seed);
  return { seed, edges: rnd() < 0.35 ? 'solid' : 'open', pairs: 2 + Math.floor(rnd() * 5) };
}

export function createState({ mode = 'classic', speed = 'normal', edges = 'open', seed = 1, day = null, pace = 5, w = mode === 'retro' ? RETRO.w : SIZE, h = mode === 'retro' ? RETRO.h : SIZE } = {}) {
  const daily = mode === 'daily' ? dailyBoard(day) : null;
  const board = { w, h, edges: daily ? daily.edges : mode === 'rush' ? 'open' : edges };
  const start = daily ? daily.seed : seed >>> 0;
  return growApples({
    ...board,
    mode,
    day,
    speed: ['daily', 'rush', 'retro'].includes(mode) ? 'normal' : speed,
    pace: mode === 'retro' ? Math.min(RETRO.levels, Math.max(1, Math.round(pace) || 1)) : null, // Retro's speed level
    seed: start,
    status: 'ready', // ready | playing | over
    cause: null, // self | hedge | edge | time | full
    snake: startSnake(h),
    left: null, // the square the tail has just left, for drawing
    dir: 'right',
    turns: [], // asked for, not yet made
    walls: daily ? plantWalls(board, start, daily.pairs) : mode === 'maze' ? plantWalls(board, hash(start, 1), 3) : [],
    fruit: [],
    apples: 0, // grown so far
    eaten: 0,
    score: 0,
    combo: 0,
    comboLeft: 0,
    bestCombo: 0,
    slowLeft: 0,
    level: 1,
    levelEaten: 0,
    longest: 3,
    time: 0,
    events: [], // what the last step did, for sounds and sparks
  });
}

export function stepMs(state) {
  if (state.mode === 'rush') return RUSH_PACE;
  if (state.mode === 'retro') return RETRO_PACE[state.pace - 1];
  const { start, less, least } = PACE[state.speed];
  // Each maze begins gently again, though a little quicker than the last.
  const fruit = state.mode === 'maze' ? state.levelEaten + (state.level - 1) * 3 : state.eaten;
  return Math.max(least, start - fruit * less) * (state.slowLeft > 0 ? SLOWDOWN : 1);
}

export const timeLeft = (state) => Math.max(0, RUSH_MS - state.time);

// ---- Playing ----

const across = (a, b) => (DIRS[a].x === 0) !== (DIRS[b].x === 0);

function turn(state, dir) {
  if (state.status === 'over' || !Object.hasOwn(DIRS, dir)) return state;
  const last = state.turns.at(-1) || state.dir;
  const turns = across(last, dir) && state.turns.length < 3 ? [...state.turns, dir] : state.turns;
  return { ...state, turns, status: 'playing' };
}

const over = (state, cause) => ({ ...state, status: 'over', cause, events: [...state.events, { type: 'over', cause }] });

function nextMaze(state) {
  const level = state.level + 1;
  const { w, h, edges } = state;
  return growApples({
    ...state,
    level,
    levelEaten: 0,
    status: 'ready', // time to look at the new hedges
    snake: startSnake(h),
    left: null,
    dir: 'right',
    turns: [],
    fruit: [],
    apples: 0,
    combo: 0,
    comboLeft: 0,
    slowLeft: 0,
    walls: plantWalls({ w, h, edges }, hash(state.seed, level), Math.min(2 + level, 10)),
    events: [...state.events, { type: 'level', level }],
  });
}

function eat(state, fruit) {
  const retro = state.mode === 'retro'; // no combos or special fruit: a faster level is worth more instead
  const combo = state.comboLeft > 0 && !retro ? Math.min(state.combo + 1, MAX_COMBO) : 1;
  const points = retro ? state.pace : FRUIT[fruit.type].points * combo;
  let next = {
    ...state,
    fruit: state.fruit.filter((f) => f !== fruit),
    eaten: state.eaten + 1,
    levelEaten: state.levelEaten + 1,
    score: state.score + points,
    combo,
    comboLeft: COMBO_STEPS,
    bestCombo: Math.max(state.bestCombo, combo),
    slowLeft: fruit.type === 'grapes' ? SLOW_STEPS : state.slowLeft,
    longest: Math.max(state.longest, state.snake.length),
    events: [...state.events, { type: 'eat', fruit: fruit.type, x: fruit.x, y: fruit.y, points, combo }],
  };
  if (next.snake.length + next.walls.length >= next.w * next.h) return over(next, 'full');
  if (next.mode === 'maze' && next.levelEaten >= MAZE_FRUIT) return nextMaze(next);
  next = growApples(next);
  if (!retro && fruit.type === 'apple' && next.fruit.every((f) => f.type === 'apple')) {
    const chance = random(hash(next.seed, next.level, 'extra', next.apples))();
    // Slowing down would only waste the clock in Rush, so no grapes there.
    if (chance < 0.18) next = addFruit(next, 'star', next.apples);
    else if (chance < 0.32 && next.mode !== 'rush') next = addFruit(next, 'grapes', next.apples);
  }
  return next;
}

function step(before) {
  if (before.status !== 'playing') return before;
  const [wanted, ...turns] = before.turns;
  const time = before.time + stepMs(before);
  const comboLeft = Math.max(0, before.comboLeft - 1);
  const state = {
    ...before,
    time,
    dir: wanted || before.dir,
    turns,
    comboLeft,
    combo: comboLeft ? before.combo : 0,
    slowLeft: Math.max(0, before.slowLeft - 1),
    fruit: before.fruit.map((f) => ({ ...f, left: f.left - 1 })).filter((f) => f.left > 0),
    events: [],
  };
  const head = ahead(state, state.snake[0], state.dir);
  if (!head) return over(state, 'edge');
  if (has(state.walls, head)) return over(state, 'hedge');
  const fruit = state.fruit.find((f) => same(f, head));
  // The tail moves away in the same step, so its square is free, unless eating keeps it there.
  const body = fruit ? state.snake : state.snake.slice(0, -1);
  if (has(body, head)) return over(state, 'self');
  state.snake = [head, ...body];
  state.left = fruit ? null : before.snake.at(-1);
  const next = fruit ? eat(state, fruit) : state;
  return next.mode === 'rush' && next.status === 'playing' && next.time >= RUSH_MS ? over(next, 'time') : next;
}

export function reduce(state, action) {
  switch (action.type) {
    case 'turn': return turn(state, action.dir);
    case 'start': return state.status === 'ready' ? { ...state, status: 'playing' } : state;
    case 'step': return step(state);
    default: return state;
  }
}
