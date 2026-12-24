import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, SPEEDS, EDGES, RUSH_MS, MAZE_FRUIT, MAX_COMBO, COMBO_STEPS, createState, reduce, stepMs, plantWalls, isFair, hash } from '../js/rules.js';
import { chooseTurn } from '../js/bot.js';

const turn = (s, dir) => reduce(s, { type: 'turn', dir });
const step = (s) => reduce(s, { type: 'step' });
const start = (options, change = {}) => ({ ...reduce(createState(options), { type: 'start' }), ...change });
const cells = (...list) => list.map(([x, y]) => ({ x, y }));
const apple = (x, y, type = 'apple') => ({ x, y, type, left: 99 });

test('nothing moves until the first turn', () => {
  const s = createState();
  assert.equal(step(s), s);
  assert.equal(turn(s, 'up').status, 'playing');
});

test('two quick turns are both made, one per step', () => {
  let s = turn(turn(start({}, { fruit: [] }), 'up'), 'left');
  s = step(s);
  assert.deepEqual(s.snake[0], { x: 6, y: 9 });
  s = step(s);
  assert.deepEqual(s.snake[0], { x: 5, y: 9 });
});

test('turning straight back is ignored, also behind another turn', () => {
  assert.deepEqual(turn(start(), 'left').turns, []);
  assert.deepEqual(turn(turn(start(), 'up'), 'down').turns, ['up']);
});

test('the square the tail is leaving is free to enter', () => {
  const s = step(start({}, { fruit: [], dir: 'left', turns: ['down'], snake: cells([5, 5], [6, 5], [6, 6], [5, 6]) }));
  assert.equal(s.status, 'playing');
  assert.deepEqual(s.snake[0], { x: 5, y: 6 });
});

test('running into yourself ends the game', () => {
  const s = step(start({}, { fruit: [], dir: 'left', turns: ['down'], snake: cells([5, 5], [6, 5], [6, 6], [5, 6], [4, 6]) }));
  assert.deepEqual([s.status, s.cause], ['over', 'self']);
});

test('open edges lead to the other side, solid ones end the game', () => {
  const at = { fruit: [], snake: cells([19, 3], [18, 3], [17, 3]) };
  assert.deepEqual(step(start({ edges: 'open' }, at)).snake[0], { x: 0, y: 3 });
  assert.equal(step(start({ edges: 'solid' }, at)).cause, 'edge');
});

test('hedges end the game', () => {
  assert.equal(step(start({}, { fruit: [], walls: cells([7, 10]) })).cause, 'hedge');
});

test('eating grows the snake by one, and another apple appears', () => {
  const s = step(start({}, { fruit: [apple(7, 10)] }));
  assert.equal(s.snake.length, 4);
  assert.equal(s.score, 1);
  assert.equal(s.fruit.filter((f) => f.type === 'apple').length, 1);
});

test('eating quickly multiplies points, up to a limit, and the chain breaks when slow', () => {
  let s = start();
  const scores = [];
  for (let i = 0; i < 7; i++) {
    s = step({ ...s, fruit: [apple((s.snake[0].x + 1) % 20, 10)] });
    scores.push(s.events[0].points);
  }
  assert.deepEqual(scores, [1, 2, 3, 4, MAX_COMBO, MAX_COMBO, MAX_COMBO]);
  s = { ...start(), combo: 3, comboLeft: COMBO_STEPS, fruit: [] };
  for (let i = 0; i < COMBO_STEPS; i++) s = step(s);
  assert.equal(s.combo, 0);
});

test('stars wither, and grapes slow time for a while', () => {
  const s = step(start({}, { fruit: [{ x: 1, y: 1, type: 'star', left: 1 }] }));
  assert.deepEqual(s.fruit, []);
  const usual = stepMs(start());
  const slow = step(start({}, { fruit: [apple(7, 10, 'grapes')] }));
  assert.ok(stepMs(slow) > usual * 1.4);
});

test('it gets faster, but never faster than the limit', () => {
  for (const speed of SPEEDS) {
    const s = createState({ speed });
    assert.ok(stepMs({ ...s, eaten: 10 }) < stepMs(s));
    assert.equal(stepMs({ ...s, eaten: 500 }), stepMs({ ...s, eaten: 5000 }));
  }
  assert.ok(stepMs(createState({ speed: 'relaxed' })) > stepMs(createState()));
});

test('Rush lasts 90 seconds, with three apples', () => {
  const s = start({ mode: 'rush' });
  assert.equal(s.fruit.length, 3);
  assert.equal(step({ ...s, fruit: [], time: RUSH_MS - 10 }).cause, 'time');
});

test('enough fruit opens the next maze, and the score stays', () => {
  const s = step(start({ mode: 'maze' }, { levelEaten: MAZE_FRUIT - 1, score: 30, fruit: [apple(7, 10)] }));
  assert.deepEqual([s.level, s.status, s.score, s.snake.length], [2, 'ready', 31, 3]);
  assert.notDeepEqual(s.walls, start({ mode: 'maze' }).walls);
});

test('a full board is a win, not a freeze', () => {
  const s = start({ w: 7, h: 2 }, { fruit: [apple(0, 0)], dir: 'left', turns: [] });
  const rest = [];
  for (let x = 1; x < 7; x++) rest.push([x, 0]);
  for (let x = 6; x >= 0; x--) rest.push([x, 1]);
  assert.equal(step({ ...s, snake: cells(...rest) }).cause, 'full');
});

test('hedges never make a trap, and leave the start clear', () => {
  for (let seed = 0; seed < 150; seed++) {
    for (const edges of EDGES) {
      const board = { w: 20, h: 20, edges };
      const walls = plantWalls(board, hash(seed), 3 + (seed % 8));
      assert.ok(walls.length > 8, `${seed}`);
      assert.ok(isFair({ ...board, walls }), `${seed} ${edges}`);
      assert.ok(!walls.some((c) => c.y === 10 && c.x < 14));
    }
  }
});

test('a day is the same garden for everyone, and another day is another', () => {
  assert.deepEqual(createState({ mode: 'daily', day: '2026-12-24', speed: 'fast', seed: 5 }), createState({ mode: 'daily', day: '2026-12-24' }));
  assert.notDeepEqual(createState({ mode: 'daily', day: '2026-12-24' }).walls, createState({ mode: 'daily', day: '2026-12-25' }).walls);
});

test('the same turns replay the same game', () => {
  const play = () => {
    let s = createState({ mode: 'maze', seed: 42 });
    for (let i = 0; i < 400; i++) s = step(turn(s, chooseTurn(s)));
    return s;
  };
  assert.deepEqual(play(), play());
});

test('the computer plays whole games in every mode, and every state is sound', () => {
  let totals = 0;
  for (const mode of MODES) {
    for (let seed = 0; seed < 8; seed++) {
      let s = createState({ mode, seed, day: `2026-01-0${seed + 1}`, edges: EDGES[seed % 2], w: mode === 'classic' ? 12 : 20, h: mode === 'classic' ? 10 : 20 });
      let eaten = 0;
      for (let i = 0; i < 1500 && s.status !== 'over'; i++) {
        s = step(turn(s, chooseTurn(s)));
        const taken = [...s.snake, ...s.walls, ...s.fruit].map((c) => `${c.x},${c.y}`);
        assert.equal(new Set(taken).size, taken.length, `overlap in ${mode} ${seed}`);
        assert.ok(s.eaten >= eaten && s.combo <= MAX_COMBO);
        if (s.status !== 'over') assert.ok(s.fruit.some((f) => f.type === 'apple'));
        eaten = s.eaten;
      }
      totals += eaten;
    }
  }
  assert.ok(totals > 600, `only ${totals}`);
});

test('Retro: steady speed, points by level, and nothing but apples', () => {
  let s = start({ mode: 'retro', pace: 7 });
  assert.deepEqual([s.w, s.h, s.pace], [22, 13, 7]);
  const usual = stepMs(s);
  for (let i = 0; i < 6; i++) {
    s = step({ ...s, fruit: [apple(s.snake[0].x + 1, 6)] });
    assert.ok(s.fruit.every((f) => f.type === 'apple'));
  }
  assert.deepEqual([s.score, s.combo, stepMs(s)], [42, 1, usual]);
  assert.deepEqual([0, 99, 'x'].map((pace) => createState({ mode: 'retro', pace }).pace), [1, 9, 1]);
  for (let pace = 2; pace <= 9; pace++) assert.ok(stepMs(createState({ mode: 'retro', pace })) < stepMs(createState({ mode: 'retro', pace: pace - 1 })));
});
