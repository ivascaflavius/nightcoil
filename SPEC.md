# Nightcoil: specification

A browser game: the classic snake game, planted in a garden at night. Plain HTML, CSS and JavaScript modules, no framework and no build step, published on GitHub Pages. This file describes the game as it is; change it together with the code.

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
| Retro | A 22 × 13 garden on an old phone | Level 1 to 9, edges |

- **Speed:** Relaxed, Normal, Fast. **Edges:** Open (come out on the other side) or Solid.
- Each combination of mode, speed and edges has its own best score. Daily has one per day.
- Hedges come in pairs, each the other turned half way round. Every free square has at least two ways out and all are connected.
- The daily garden follows the date on the player's device.
- The nth fruit lands in the same place for everyone, unless their snake lies there.

### Links

`#daily-2026-12-24` and `#maze-k3x9-normal-open` open exactly that garden. Share is offered after a Daily or Maze game.

### Retro

- The speed is set by the level and never changes. Each bite is worth as many points as the level, so the levels share one best score per kind of edge.
- Only apples: no combos, stars or grapes.
- One colour, made of dots, four to a square. The snake jumps from square to square. Only beeps, no music.
- The phone has a keypad, also with a mouse: 2, 4, 6 and 8 steer, 5 pauses. The corner keys are only moulded in, not buttons. Swipes work too. Keys on a real keyboard press the ones on the phone, and 5 stays down while paused. Menu is a key of its own.
- **The phone, screen, pictures and sounds are our own design.** They mustn't copy or name any real phone or maker, here or in the code.

## Controls

- **Touch:** swipe anywhere on the play screen. A swipe counts after 20 px, while the finger still moves, and one long path can hold several turns. An arrow pad is also there, on the right, on the left or off; a thumb may slide across it.
- **Keyboard:** arrows or WASD, Space or P pauses, Escape opens the menu. **Mouse:** drag.
- Back on Android pauses, closes a dialog or returns to the menu before it leaves.
- **Two kinds of pause.** Space (or 5 in Retro) is quick: the garden stays in view, nothing opens, and Space again goes on at once. Escape, Back and the Pause button open the menu with sound, settings and Main menu.
- After the menu the snake waits for the next turn. The game pauses by itself when the page is hidden.

## Look

- A garden at night: dark teal lawn, glowing fruit, fireflies, a bright green snake. By day: a light lawn and a blue snake. Automatic follows the device.
- Behind it all is a garden like layers of cut paper: moon and stars or sun, hills, clipped trees, a flowering hedge, big leaves and mushrooms. It's dimmed while playing.
- The snake has rounded turns and diamonds on its back, looks at the nearest fruit and blinks. Pebbles mark open edges, a hedge solid ones. In the name, a curled-up snake is the "o".
- At open edges a part of the snake shows on the far side only while it's really crossing.
- Everything is drawn on a canvas from CSS variables. The lawn and hedges are drawn once and kept.
- Upright screens stack score, garden and pad. Wide ones put them side by side.
- The menu shows a small garden where the computer plays. It sleeps after 40 seconds without a touch.
- With reduced motion there are no sparks, fireflies or moving menu.
- Font: Fredoka, kept in the repository.

## Sound

Made in code. Each fruit in a combo sounds a note higher. Quiet music, only while playing. Two volumes and Mute.

## Languages

English and Romanian, from the device or Settings. All wording is in `js/text/`.

## Saved on the device

`nightcoil.settings.v1` and `nightcoil.records.v1`. What was saved while the game was still called Snake (`snake.*`) is carried over. Records from the first version of the game are carried over as Classic, Normal, Open. The last 60 daily gardens are kept.

## Installing, offline and updates

- Installable, and plays without a connection. Install is in Settings.
- `sw.js` keeps one whole build. A new one downloads in the background, and an Update button then shows on the menu, never during a game.
- Every push to `main` runs the tests and, if they pass, publishes to GitHub Pages (`.github/workflows/pages.yml`). It writes a fingerprint of all files into `BUILD` in `sw.js`, which is how open copies notice an update. The repository keeps `dev` there.
- For a release worth a number, raise it in `js/version.js` and `package.json`.

## Files

| File | Job |
|---|---|
| `js/rules.js` | The whole game as `reduce(state, action)`. No screen, clock or `Math.random()` |
| `js/bot.js` | A computer player, for the menu and the tests |
| `js/main.js` | Screens, dialogs and the clock |
| `js/garden.js` | All drawing |
| `js/retro.js` | Retro's screen of dots |
| `js/scene.js`, `js/logo.js` | The picture behind everything, and the name |
| `js/controls.js` | Swipes, arrow pad, keys |
| `js/audio.js` | Effects and music |
| `js/settings.js` | Reading and saving on the device |
| `js/navigation.js`, `js/phone.js` | Back button, keeping the screen lit |
| `js/updates.js`, `sw.js` | Installing, offline, updates |
| `art/cover.html` | The link preview. Open it at 1280 × 640 and save the picture as `art/cover.png` |
| `js/records.js` | Best scores, totals, days and links. Pure |

## Testing

`npm test`, with Node's own runner and no packages. The computer player plays whole games in every mode while each state is checked.

## Ideas for later

- **Shed:** drop part of the tail as a hedge to escape, then live with the maze you made.
- **Ghost:** race your own best try in the daily garden.
- **Seasons:** snow, autumn leaves and spring blossom, following the calendar.
- **Two snakes:** sharing one screen, or online.
