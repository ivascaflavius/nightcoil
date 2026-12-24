import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, addGame, bestFor, cleanRecords, dayOf, fromLink, fromOldGame, isDay, toLink } from '../js/records.js';

const game = { mode: 'classic', speed: 'normal', edges: 'open', score: 12, eaten: 7, time: 65400, longest: 10, day: null };

test('a better score is a record, an equal one isn\'t', () => {
  const first = addGame(EMPTY, game);
  assert.ok(first.isBest);
  const second = addGame(first.records, game);
  assert.ok(!second.isBest);
  assert.deepEqual([second.records.games, second.records.fruit, second.records.longestTime], [2, 14, 65]);
});

test('each speed and edge has its own best', () => {
  const { records } = addGame(EMPTY, game);
  assert.equal(bestFor(records, game), 12);
  assert.equal(bestFor(records, { ...game, edges: 'solid' }), 0);
});

test('days count tries, and old ones are let go, but never the one just played', () => {
  let records = EMPTY;
  for (let i = 0; i < 70; i++) ({ records } = addGame(records, { ...game, mode: 'daily', day: dayOf(new Date(2026, 0, 1 + i)) }));
  assert.equal(Object.keys(records.days).length, 60);
  ({ records } = addGame(records, { ...game, mode: 'daily', day: '2020-01-01' }));
  assert.deepEqual(records.days['2020-01-01'], { best: 12, tries: 1 });
});

test('the old game\'s records carry over', () => {
  const old = { snakeHighScore: '31', gamesPlayed: '9', totalApplesEaten: '80', bestTime: '122' };
  const records = fromOldGame((key) => old[key] ?? null);
  assert.equal(bestFor(records, game), 31);
  assert.deepEqual([records.games, records.fruit, records.longestTime], [9, 80, 122]);
  assert.deepEqual(fromOldGame(() => null), EMPTY);
});

test('damaged records are cleaned, not trusted', () => {
  assert.deepEqual(cleanRecords(null), EMPTY);
  assert.deepEqual(cleanRecords({ games: 'x', best: { rush: -4, 'a.b': 3.7 }, days: { nope: {}, '2026-02-30': { best: 1 }, '2026-02-03': { best: 5 } } }), { ...EMPTY, best: { 'a.b': 3 }, days: { '2026-02-03': { best: 5, tries: 0 } } });
});

test('links lead back to the same garden, and nonsense leads nowhere', () => {
  const maze = { mode: 'maze', seed: 4294967295, speed: 'fast', edges: 'solid' };
  assert.deepEqual(fromLink(toLink(maze)), maze);
  assert.deepEqual(fromLink(toLink({ mode: 'daily', day: '2026-12-24' })), { mode: 'daily', day: '2026-12-24' });
  for (const bad of ['', '#', '#daily-2026-13-40', '#maze-', '#maze-!!-fast-open', '#maze-1-warp-open']) assert.equal(fromLink(bad), null);
  assert.ok(isDay('2028-02-29') && !isDay('2027-02-29'));
});
