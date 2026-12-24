import test from 'node:test';
import assert from 'node:assert/strict';
import { direction, keyDirection } from '../js/controls.js';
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
