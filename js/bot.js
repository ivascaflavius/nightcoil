// bot.js
// A computer player: the snake on the menu, and the tests' way of playing whole games.

import { DIRS, ahead } from './rules.js';

const id = (state, c) => c.y * state.w + c.x;

// From a square, how far everything is, and which way to set off.
function explore(state, from, blocked) {
  const seen = new Map([[id(state, from), null]]);
  const queue = [{ cell: from, first: null }];
  let found = null;
  for (let i = 0; i < queue.length; i++) {
    const { cell, first } = queue[i];
    if (!found && first && state.fruit.some((f) => f.x === cell.x && f.y === cell.y)) found = first;
    for (const dir of Object.keys(DIRS)) {
      const next = ahead(state, cell, dir);
      if (!next || blocked.has(id(state, next)) || seen.has(id(state, next))) continue;
      seen.set(id(state, next), first || dir);
      queue.push({ cell: next, first: first || dir });
    }
  }
  return { found, room: seen.size };
}

export function chooseTurn(state) {
  const blocked = new Set([...state.walls, ...state.snake.slice(0, -1)].map((c) => id(state, c)));
  const head = state.snake[0];
  const roomAfter = (dir) => {
    const next = ahead(state, head, dir);
    if (!next || blocked.has(id(state, next))) return -1;
    return explore(state, next, new Set([...blocked, id(state, next)])).room;
  };
  const { found } = explore(state, head, blocked);
  if (found && roomAfter(found) >= state.snake.length) return found;
  // No safe way to the fruit: go where there's most room.
  return Object.keys(DIRS).map((dir) => [dir, roomAfter(dir) + (dir === state.dir ? 0.5 : 0)]).sort((a, b) => b[1] - a[1])[0][0];
}
