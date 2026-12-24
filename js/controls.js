// controls.js
// Turns swipes, the arrow pad and keys into up, down, left and right.

// How far a finger goes before it counts. Short, because the snake doesn't wait.
export const SWIPE = 20;

export function direction(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
// Number keys: the pad on a keyboard goes by its arrows, the row above the
// letters goes by a phone's keypad, where 2 is at the top.
Object.assign(KEYS, { Numpad8: 'up', Numpad2: 'down', Numpad4: 'left', Numpad6: 'right' });

// Retro's keypad. A corner key turns whichever of its two ways the snake can
// go, so each thumb needs only one or two keys.
export const KEYPAD = { 1: ['up', 'left'], 2: ['up'], 3: ['up', 'right'], 4: ['left'], 6: ['right'], 7: ['down', 'left'], 8: ['down'], 9: ['down', 'right'] };
export function keypadTurn(key, heading) {
  const sideways = heading === 'left' || heading === 'right';
  const ways = KEYPAD[key] || [];
  return ways.length < 2 ? ways[0] : ways.find((dir) => (dir === 'left' || dir === 'right') !== sideways);
}

export const keyDirection = (event) => (event.ctrlKey || event.metaKey || event.altKey ? null : KEYS[event.code] || null);

// Swipes count while the finger still moves, and one long path can hold many
// turns: after each, measuring starts again from where the finger is.
export function onSwipe(el, turn) {
  let id = null;
  let from = null;
  let last = null;
  el.addEventListener('pointerdown', (e) => {
    if (id !== null || e.button > 0 || e.target.closest('button, .pad')) return;
    id = e.pointerId;
    from = { x: e.clientX, y: e.clientY };
    last = null;
    el.setPointerCapture(id);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < SWIPE) return;
    const dir = direction(dx, dy);
    from = { x: e.clientX, y: e.clientY };
    if (dir !== last) turn(dir);
    last = dir;
  });
  const end = (e) => { if (e.pointerId === id) id = null; };
  el.addEventListener('lostpointercapture', end);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

// The whole pad listens, not its four buttons: a thumb may land between two,
// or slide from one to the next without lifting.
export function onPad(pad, turn) {
  let id = null;
  let held = null;
  const press = (dir) => {
    if (dir === held) return;
    held = dir;
    for (const b of pad.children) b.classList.toggle('held', b.dataset.dir === dir);
    if (dir) turn(dir);
  };
  const aim = (e) => {
    const box = pad.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) > box.width * 0.1) press(direction(dx, dy));
  };
  pad.addEventListener('pointerdown', (e) => {
    if (id !== null || e.button > 0) return;
    id = e.pointerId;
    pad.setPointerCapture(id);
    aim(e);
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) aim(e); });
  const end = (e) => { if (e.pointerId === id) { id = null; press(null); } };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  // From a keyboard or a screen reader, a click comes without a pointer.
  pad.addEventListener('click', (e) => { const dir = e.target.closest('button')?.dataset.dir; if (dir && e.detail === 0) turn(dir); });
}
