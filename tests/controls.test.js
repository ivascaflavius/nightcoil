import test from 'node:test';
import assert from 'node:assert/strict';
import { picture, dotsFor } from '../js/retro.js';
import { createState } from '../js/rules.js';
import { direction, keyDirection, keypadTurn } from '../js/controls.js';
import { backAction } from '../js/navigation.js';

test('a swipe goes the way it mostly points', () => {
  assert.deepEqual([[30, 5], [-30, 5], [5, 30], [5, -30]].map(([x, y]) => direction(x, y)), ['right', 'left', 'down', 'up']);
});

test('WASD goes by the place of the keys, and shortcuts are left alone', () => {
  assert.equal(keyDirection({ code: 'KeyA' }), 'left');
  assert.equal(keyDirection({ code: 'KeyA', ctrlKey: true }), null);
  assert.equal(keyDirection({ code: 'KeyQ' }), null);
});

test('Back never drops a game by accident', () => {
  assert.equal(backAction({ screen: 'menu', dialog: null }), 'exit');
  assert.equal(backAction({ screen: 'menu', dialog: 'about' }), 'close-dialog');
  assert.equal(backAction({ screen: 'play', dialog: null }), 'pause');
  assert.equal(backAction({ screen: 'play', dialog: 'pause' }), 'resume');
  assert.equal(backAction({ screen: 'play', dialog: 'over' }), 'menu');
});

test('corner keys turn whichever way fits', () => {
  assert.deepEqual([keypadTurn(1, 'right'), keypadTurn(1, 'up'), keypadTurn(9, 'left'), keypadTurn(9, 'down')], ['up', 'left', 'down', 'right']);
  assert.deepEqual([2, 4, 6, 8, 5].map((key) => keypadTurn(key, 'up')), ['up', 'left', 'right', 'down', undefined]);
});

test('Retro joins the snake across an open edge, and stays on its screen', () => {
  const s = { ...createState({ mode: 'retro' }), fruit: [], snake: [{ x: 0, y: 5 }, { x: 21, y: 5 }, { x: 20, y: 5 }] };
  const { wide, high } = dotsFor(s);
  const dots = picture(s, 120);
  assert.ok(dots.every(([x, y]) => x >= 0 && y >= 0 && x < wide && y < high));
  assert.ok(picture(s, 120, true).length < dots.length);
});
