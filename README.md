![Nightcoil](art/cover.png)

# Nightcoil

The classic snake game, planted in a garden at night, for phones, tablets and computers.

### [▶ Play it now](https://ivascaflavius.github.io/nightcoil/)

Nothing to download and no account. You can also install it from Settings and play offline.

## Five ways to play

- **Classic:** eat, grow, don't bite yourself. Choose the speed, and open or solid edges.
- **Daily:** a new garden every day, the same for everyone. Share the link and compare scores.
- **Rush:** 90 seconds and three apples at once.
- **Maze:** hedges everywhere, and a new maze every six fruit.
- **Retro:** big dots, beeps and a keypad, on a chunky old phone. Nine levels.

Eat quickly to build a combo of up to ×5. Stars are worth more but wither. Grapes slow time.

## Controls

- **Touch:** swipe anywhere, or use the arrow pad (left, right or off in Settings).
- **Keyboard:** arrow keys or WASD. Space pauses.
- **Mouse:** drag in the direction you want.

## Good to know

- In English and Romanian, with day and night themes, sound effects and quiet music.
- Settings and records stay on your device. Nothing is sent anywhere.

## Run it yourself

There's no build step, but it needs a web server. Opening `index.html` straight from the folder doesn't work.

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Add `?sw` to the address to try it offline.

With Node 22 or newer:

```bash
npm test
```

Every push to `main` runs the tests, then publishes to GitHub Pages. How everything works is in [SPEC.md](SPEC.md).

## Credits

An idea by [Flavius Ivașca](https://github.com/ivascaflavius), expanded and built using AI. The font is [Fredoka](https://github.com/hafontia/Fredoka-One), under the [SIL Open Font License](fonts/LICENSE.txt).

## License

[MIT](LICENSE). Use it, change it and share it.
