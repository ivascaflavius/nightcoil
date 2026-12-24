# Snake: specification

A browser game: classic Snake, planted in a garden at night. Plain HTML, CSS and JavaScript modules, no framework and no build step, published on GitHub Pages. This file describes the game as it is; change it together with the code.

## Aims

- Good on a phone first, and just as good on a tablet or a computer.
- Fair: every death is the player's own doing, and a fruit never lands in a trap.
- Quick to start: open, Play, first swipe.

## Rules

- The garden is 20 × 20 squares. The snake starts three squares long, heading right, and waits for the first turn.
- Turns are buffered, up to three. Turning straight back is ignored.
- The tail leaves its square in the same step, so following it closely is safe.
- The game ends on the snake itself, a hedge, or a solid edge. Filling the whole garden wins.
- Each fruit eaten makes the snake one longer and, except in Rush, a little faster.

### Fruit

| Fruit | Points | What it does |
|---|---|---|
| Apple | 1 | Always there |
| Star | 3 | Withers after 42 steps |
| Grapes | 2 | Slow time for 32 steps. Wither after 60. Never in Rush |

A star or grapes may appear after an apple is eaten, one at a time. Each fruit has its own shape as well as its own colour.

### Combo

Eating again within 24 steps raises the multiplier by one, up to ×5. It counts steps, not seconds, so it's as hard at every speed.

## Ways to play

| Mode | What's different | Choices |
|---|---|---|
| Classic | Nothing | Speed, edges |
| Daily | One garden a day, with the same hedges, edges and fruit for everyone. Any number of tries | None |
| Rush | 90 seconds, three apples at once, constant speed | None |
| Maze | Hedges. Every 6 fruit opens the next maze, denser and a little quicker. The score carries on, the length starts again | Speed, edges |

- **Speed:** Relaxed, Normal, Fast. **Edges:** Open (come out on the other side) or Solid.
- Each combination of mode, speed and edges has its own best score. Daily has one per day.
- Hedges come in pairs, each the other turned half way round. Every free square has at least two ways out and all are connected.
- The daily garden follows the date on the player's device.
- The nth fruit lands in the same place for everyone, unless their snake lies there.

### Links

`#daily-2026-12-24` and `#maze-k3x9-normal-open` open exactly that garden. Share is offered after a Daily or Maze game.

## Files

| File | Job |
|---|---|
| `js/rules.js` | The whole game as `reduce(state, action)`. No screen, clock or `Math.random()` |
| `js/bot.js` | A computer player, for the menu and the tests |
| `js/records.js` | Best scores, totals, days and links. Pure |

## Testing

`npm test`, with Node's own runner and no packages. The computer player plays whole games in every mode while each state is checked.
