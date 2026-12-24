// main.js
// Screens, dialogs and the clock. The rules live in rules.js, the drawing in
// garden.js, the words in text.js.

import { APP_VERSION } from './version.js';
import { T, LANGUAGES, language } from './text.js';
import { getRecords, getSettings, saveRecords, saveSettings } from './settings.js';
import { COMBO_STEPS, EDGES, MAZE_FRUIT, MODES, RETRO, SLOW_STEPS, SPEEDS, createState, reduce, stepMs, timeLeft } from './rules.js';
import { addGame, bestFor, dayOf, fromLink, toLink } from './records.js';
import { chooseTurn } from './bot.js';
import { createGarden, drawFruit, readColours } from './garden.js';
import { createRetro } from './retro.js';
import { KEYPAD, keyDirection, onPad, onSwipe } from './controls.js';
import { writeLogo } from './logo.js';
import { drawScene } from './scene.js';
import { createNavigation } from './navigation.js';
import { keepAwake, preventAccidents, watchTouches } from './phone.js';
import { playSound, setMusic, startAudio, updateSound } from './audio.js';
import * as Updates from './updates.js';

const PROFILE = 'https://github.com/ivascaflavius';
const REPOSITORY = `${PROFILE}/nightcoil`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');

let screen = 'menu'; // menu | play
let dialog = null; // pause | how | over | settings | records | about | install | tabs
let shown = null; // the dialog on screen, which only slides in once
let state = null;
let waiting = false; // 'turn' after the menu: the snake stays until the next turn. 'rest': a quick pause, with no menu
let linked = null; // a garden opened from a link
let result = null; // of the game just finished

// ---- Building blocks ----

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return el;
}
const button = (label, onclick, kind = '') => h('button', { type: 'button', class: `btn ${kind}`, onclick }, label);
const link = (label, href) => h('a', { class: 'btn quiet', href, target: '_blank', rel: 'noopener' }, label);
function svg(size, ...paths) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', `0 0 ${size} ${size}`);
  el.setAttribute('aria-hidden', 'true');
  for (const d of paths) el.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')).setAttribute('d', d);
  return el;
}
const pick = (label, names, options, chosen, choose) => h('div', { class: 'pick', role: 'group', 'aria-label': label },
  options.map((id) => h('button', { type: 'button', 'aria-pressed': String(id === chosen), onclick: () => choose(id) }, names[id])));
const option = (label, names, options, chosen, choose, kind = '') => h('div', { class: `option ${kind}` }, h('span', {}, label), pick(label, names, options, chosen, choose));

const clock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const dayName = (day) => new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00`));
const today = () => dayOf(new Date());

// ---- The chosen game ----

function chosen() {
  const { mode, speed, edges, pace } = getSettings();
  return { mode, speed, edges, pace, day: mode === 'daily' ? today() : null, ...linked };
}
function choose(change) { linked = null; saveSettings(change); playSound('tap'); render(); }

function openLink() {
  const found = fromLink(location.hash);
  if (!found) return;
  linked = found;
  saveSettings({ mode: found.mode, ...(found.speed && { speed: found.speed, edges: found.edges }) });
  history.replaceState(history.state, '', location.pathname + location.search); // a reload then starts as usual
}

// Retro plays differently enough to be explained on its own.
const isRetro = () => (screen === 'play' ? state : getSettings()).mode === 'retro';
const lesson = () => (isRetro() ? 'explainedRetro' : 'explained');

function play() {
  if (!getSettings()[lesson()]) { open('how'); return; }
  state = createState({ seed: Math.floor(Math.random() * 2 ** 32), ...chosen() });
  waiting = false;
  result = null;
  garden.reset();
  go('play');
}

// ---- The play screen, built once: it changes with every step ----

const board = h('canvas', { role: 'img', 'aria-label': T.garden });
const garden = createGarden(board);
const hud = {
  score: h('span', {}), best: h('small', {}), goal: h('div', { class: 'goal' }),
  combo: h('div', { class: 'effect' }, h('span', {}), h('i')), slow: h('div', { class: 'effect slow' }, h('span', {}, T.slow), h('i')),
  hint: h('div', { class: 'hint', 'aria-live': 'polite' }),
};
const ARROW = 'M12 5 21 18H3z';
const pad = h('div', { class: 'pad', role: 'group', 'aria-label': T.pad }, ['up', 'left', 'right', 'down'].map((dir) => {
  const arrow = svg(24, ARROW);
  arrow.style.rotate = { up: '0deg', left: '-90deg', right: '90deg', down: '180deg' }[dir];
  return h('button', { type: 'button', 'data-dir': dir, 'aria-label': T.directions[dir] }, arrow);
}));
const stage = h('div', { class: 'stage', onclick: () => { if (performance.now() - lastTurn > 400) begin(); } }, board, hud.hint);
const playScreen = h('div', { class: 'play' },
  h('div', { class: 'bar' },
    h('div', { class: 'score' }, hud.score, hud.best), hud.goal,
    button(T.pause, () => pause(), 'quiet')),
  h('div', { class: 'effects' }, hud.combo, hud.slow),
  stage, pad);

// ---- Retro's own play screen: an old phone of our own design ----

const lcd = h('canvas', { role: 'img', 'aria-label': T.garden });
const retro = createRetro(lcd);
const lcdHint = h('div', { class: 'lcd-hint', 'aria-live': 'polite' });
const glass = h('div', { class: 'glass', onclick: () => { if (performance.now() - lastTurn > 400) begin(); } }, lcd, lcdHint);
const keys = {}; // by direction, and "rest" for the one in the middle
const keypad = h('div', { class: 'keypad', role: 'group', 'aria-label': T.pad }, Array.from({ length: 9 }, (_, i) => {
  const number = i + 1;
  const dir = KEYPAD[number];
  if (!dir && number !== 5) return h('div', { class: 'blank', 'aria-hidden': 'true' }, String(number)); // moulded into the phone, not a button
  const mark = svg(24, dir ? ARROW : 'M7 5h4v14H7zM13 5h4v14h-4z');
  mark.style.rotate = { left: '-90deg', right: '90deg', down: '180deg' }[dir] || '0deg';
  const press = dir ? () => steer(dir) : toggleRest;
  const el = h('button', { type: 'button', class: dir ? 'main-key' : '', 'aria-label': dir ? T.directions[dir] : T.pause }, h('span', { 'aria-hidden': 'true' }, String(number)), mark);
  // On press, not on release: the snake doesn't wait. A click without a
  // pointer comes from a keyboard or a screen reader.
  el.addEventListener('pointerdown', (e) => { if (!e.button) press(); });
  el.addEventListener('click', (e) => { if (e.detail === 0) press(); });
  keys[dir || 'rest'] = el;
  return el;
}));
// Keys on a real keyboard press the ones on the phone.
const holdKey = (name, down) => keys[name].classList.toggle('down', down);
const letKeysGo = () => Object.keys(keys).forEach((name) => holdKey(name, name === 'rest' && waiting === 'rest'));
const retroScreen = h('div', { class: 'retro' }, h('div', { class: 'handset' },
  h('div', { class: 'face' }, h('div', { class: 'speaker', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), glass, h('div', { class: 'under' }, h('button', { type: 'button', class: 'soft-key', onclick: () => pause() }, T.menuKey), h('div', { class: 'brand', 'aria-hidden': 'true' }, T.title))),
  keypad));

function updateRetro() {
  const best = Math.max(bestFor(getRecords(), state), state.score);
  lcd.setAttribute('aria-label', `${T.garden}. ${T.score} ${state.score}, ${T.best} ${best}`);
  lcdHint.hidden = !(state.status === 'ready' || waiting);
  put(lcdHint, lcdHint.hidden ? '' : waiting === 'rest' ? T.paused : mouse.matches ? T.readyKeys : T.readyTouch);
  letKeysGo();
}
const drawRetro = (now) => retro.draw(state, Math.max(bestFor(getRecords(), state), state.score), now);

// Only touches the page where something changed.
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
function effect(el, on, left) {
  el.classList.toggle('on', on);
  if (on) el.lastChild.style.setProperty('--left', left);
}

function updateHud() {
  if (state.mode === 'retro') { updateRetro(); return; }
  const best = Math.max(bestFor(getRecords(), state), state.score);
  put(hud.score, String(state.score));
  put(hud.best, `${T.best} ${best}`);
  const [main, more] = state.mode === 'rush' ? [clock(timeLeft(state) + 999), '']
    : state.mode === 'maze' ? [T.mazeLevel(state.level), T.toGo(MAZE_FRUIT - state.levelEaten)]
      : state.mode === 'daily' ? [T.modes.daily, dayName(state.day)] : [`${T.length} ${state.snake.length}`, ''];
  const goal = `${main}|${more}`;
  if (hud.goal.dataset.now !== goal) { hud.goal.dataset.now = goal; hud.goal.replaceChildren(main, ...(more ? [h('span', {}, more)] : [])); }
  hud.goal.classList.toggle('hurry', state.mode === 'rush' && timeLeft(state) < 10000);
  effect(hud.combo, state.combo > 1, state.comboLeft / COMBO_STEPS);
  if (state.combo > 1) put(hud.combo.firstChild, T.combo(state.combo));
  effect(hud.slow, state.slowLeft > 0, state.slowLeft / SLOW_STEPS);
  hud.hint.hidden = !(state.status === 'ready' || waiting);
  stage.classList.toggle('resting', waiting === 'rest');
  if (!hud.hint.hidden) {
    const start = mouse.matches ? T.readyKeys : T.readyTouch;
    if (waiting === 'rest') hud.hint.replaceChildren(h('b', {}, T.paused), mouse.matches ? T.goOnKeys : T.goOnTouch);
    else hud.hint.replaceChildren(...(state.mode === 'maze' && state.status === 'ready' ? [h('b', {}, T.mazeLevel(state.level))] : []), start);
  }
}

// ---- The clock ----

let running = 0; // the animation frame asked for
let before = 0;
let saved = 0; // time gone by since the last step
let lastTurn = 0;
let deafUntil = 0; // a swipe that finished one maze mustn't start the next

const moving = () => screen === 'play' && !dialog && !document.hidden && state.status === 'playing' && !waiting;
const progress = () => (state.status === 'playing' ? Math.min(1, saved / stepMs(state)) : 1);

function wake() { if (!running) { before = performance.now(); running = requestAnimationFrame(frame); } }

function frame(now) {
  running = 0;
  const gone = Math.min(100, now - before); // after a hiccup, don't rush to catch up
  before = now;
  if (moving()) {
    saved += gone;
    while (moving() && saved >= stepMs(state)) { saved -= stepMs(state); advance(now); }
  }
  if (screen === 'play') { if (state.mode === 'retro') drawRetro(now); else garden.draw(state, progress(), now); }
  if (moving() || (screen === 'play' && (state.mode === 'retro' ? retro.busy(now) : garden.busy()))) running = requestAnimationFrame(frame);
}

function advance(now) {
  state = reduce(state, { type: 'step' });
  const old = state.mode === 'retro';
  if (!old) garden.react(state.events, state, now);
  for (const e of state.events) {
    if (e.type === 'eat') playSound(old ? 'beep' : e.fruit, e.combo);
    if (e.type === 'level') { playSound('level'); saved = 0; deafUntil = now + 500; }
    if (e.type === 'over') finish();
  }
  updateHud();
}

function finish() {
  const { records, isBest } = addGame(getRecords(), state);
  saveRecords(records);
  const finished = state;
  const died = !['time', 'full'].includes(state.cause);
  result = { isBest };
  if (died && state.mode === 'retro') retro.died(performance.now());
  playSound(state.mode === 'retro' ? 'buzz' : died && !isBest ? 'over' : isBest ? 'best' : 'level');
  if (died) navigator.vibrate?.(60);
  // A moment to see what happened, and for the thumb to stop.
  setTimeout(() => { if (state === finished && screen === 'play') open('over'); }, 750);
}

function begin() {
  if (screen !== 'play' || dialog || performance.now() < deafUntil) return;
  if (waiting) { waiting = false; ambience(); }
  else if (state.status === 'ready') state = reduce(state, { type: 'start' });
  else return;
  updateHud();
  wake();
}

function steer(dir) {
  if (screen !== 'play' || dialog || state.status === 'over' || performance.now() < deafUntil) return;
  lastTurn = performance.now();
  state = reduce(state, { type: 'turn', dir });
  if (waiting) { waiting = false; ambience(); }
  if (!running) { updateHud(); wake(); }
}

// The quick pause: the garden stays in view and nothing opens. Escape, Back
// and the button open the menu instead.
function toggleRest() {
  if (screen !== 'play' || dialog || state.status === 'over') return;
  if (state.status === 'ready' || waiting) { begin(); return; }
  waiting = 'rest';
  lastTurn = performance.now();
  playSound(state.mode === 'retro' ? 'beep' : 'tap');
  ambience();
  updateHud();
}

// ---- The menu's own little garden, where the computer plays ----

const heroBoard = h('canvas', { 'aria-hidden': 'true' });
const hero = h('div', { class: 'hero' }, heroBoard);
const heroGarden = createGarden(heroBoard);
const heroRetro = createRetro(heroBoard);
function drawDemo(t, now) { if (demo.mode === 'retro') heroRetro.draw(demo, demo.score, now); else heroGarden.draw(demo, t, now); }
let demo = null;
let demoFrame = 0;
let demoUntil = 0;

function planDemo() {
  const { clientWidth: wide, clientHeight: high } = hero;
  if (screen !== 'menu' || high < 90 || wide < 200) { hero.style.visibility = 'hidden'; demo = null; return; }
  hero.style.visibility = '';
  const cell = Math.max(20, Math.min(30, wide / 15));
  const { mode, edges } = getSettings();
  const size = mode === 'retro' ? { w: RETRO.w, h: RETRO.h } : { w: Math.max(9, Math.floor(wide / cell) - 1), h: Math.max(3, Math.min(13, Math.floor(high / cell) - 1)) };
  if (!demo || demo.w !== size.w || demo.h !== size.h || demo.mode !== mode || demo.asked !== edges) {
    demo = { ...createState({ mode, edges, day: today(), seed: Math.floor(Math.random() * 1e9), ...size }), asked: edges };
    for (let i = 0; i < 25; i++) demo = stepDemo(demo);
  }
  heroBoard.classList.toggle('lcd', mode === 'retro');
  (mode === 'retro' ? heroRetro : heroGarden).resize(wide, high, size);
  drawDemo(1, 1000);
  playDemo();
}
function stepDemo(d) {
  if (d.status === 'over' || d.snake.length > d.w * d.h * 0.4) return { ...createState({ ...d, edges: d.asked, seed: d.seed + 1 }), asked: d.asked };
  return reduce(reduce(d, { type: 'turn', dir: chooseTurn(d) }), { type: 'step' });
}
function playDemo() {
  cancelAnimationFrame(demoFrame);
  if (calm.matches || !demo || screen !== 'menu' || dialog) return;
  let last = performance.now();
  let gone = 0;
  const tick = (now) => {
    // Left alone it goes to sleep, so an idle menu uses no battery.
    if (!demo || screen !== 'menu' || dialog || document.hidden || now > demoUntil) { document.body.classList.remove('awake'); return; }
    gone += Math.min(100, now - last);
    last = now;
    while (gone >= 170) { gone -= 170; demo = stepDemo(demo); if (demo.mode !== 'retro') heroGarden.react(demo.events, demo, now); }
    drawDemo(gone / 170, now);
    demoFrame = requestAnimationFrame(tick);
  };
  document.body.classList.add('awake');
  demoFrame = requestAnimationFrame(tick);
}
function stirDemo() {
  const asleep = performance.now() > demoUntil;
  demoUntil = performance.now() + 40000;
  if (asleep) playDemo();
}

// ---- Screens ----

// Nine buttons side by side would be too small for a thumb.
function levelOption() {
  const { pace } = getSettings();
  const change = (by, label, sign) => {
    const el = h('button', { type: 'button', 'aria-label': label, onclick: () => { if (pace + by >= 1 && pace + by <= RETRO.levels) choose({ pace: pace + by }); } }, sign);
    el.setAttribute('aria-disabled', String(pace + by < 1 || pace + by > RETRO.levels));
    return el;
  };
  return h('div', { class: 'option' }, h('span', {}, T.level),
    h('div', { class: 'pick stepper', role: 'group', 'aria-label': T.level }, change(-1, T.slower, '−'), h('output', {}, String(pace)), change(1, T.faster, '+')));
}

const ICONS = {
  classic: ['M5 21h11a5 5 0 0 0 0-10h-4a4 4 0 0 1 0-8h9', 'M23 3h.1'],
  daily: ['M5 6h18v17H5z', 'M5 12h18M10 3v5M18 3v5', 'M14 17.5h.1'],
  rush: ['M14 7a9 9 0 1 0 .1 0', 'M14 11v5l3 2M11 3h6'],
  maze: ['M4 4h20v20H4', 'M4 10v14M10 4v13h8v-6'],
  retro: ['M8 3h12v22H8z', 'M11.5 7h5v5h-5z', 'M11.5 17h.1M16.5 17h.1M11.5 21h.1M16.5 21h.1'],
};

const screens = {
  menu: () => {
    const game = chosen();
    const { mode } = game;
    const { days } = getRecords();
    const best = bestFor(getRecords(), game);
    const info = mode === 'daily' ? T.modeInfo.daily(dayName(game.day), days[game.day]?.tries || 0) : T.modeInfo[mode];
    return h('div', { class: 'menu' },
      writeLogo(h('h1'), T.title), hero,
      // Only here, so an update never interrupts a game.
      Updates.updateReady() && button(T.update, async () => { if (!await Updates.switchToUpdate()) open('tabs'); }, 'update'),
      h('div', { class: 'panel' },
        h('div', { class: 'modes' }, MODES.map((id) => h('button', { type: 'button', class: 'mode', 'aria-pressed': String(id === mode), onclick: () => choose({ mode: id }) }, svg(28, ...ICONS[id]), h('span', {}, T.modes[id])))),
        h('div', { class: 'about-mode soft' }, h('p', {}, info, best > 0 && ` ${T.best}: ${best}.`)),
        h('div', { class: `options${mode === 'daily' || mode === 'rush' ? ' none' : ''}` },
          mode === 'retro' ? levelOption() : option(T.speed, T.speeds, SPEEDS, game.speed, (speed) => choose({ speed })),
          option(T.edges, T.edgeNames, EDGES, game.edges, (edges) => choose({ edges }))),
        button(T.play, play, 'go'),
        h('div', { class: 'row' },
          button(T.records, () => open('records'), 'quiet'),
          button(T.settings, () => open('settings'), 'quiet'),
          button(T.about, () => open('about'), 'quiet'))));
  },
  play: () => {
    if (state.mode === 'retro') return retroScreen;
    playScreen.className = `play pad-${getSettings().pad}`;
    return playScreen;
  },
};

// ---- Dialogs ----

function mute() {
  const { muted } = getSettings();
  const el = button(T.mute, () => { saveSettings({ muted: !muted }); updateSound(); render(); }, 'quiet');
  el.setAttribute('aria-pressed', String(muted));
  if (muted) el.style.boxShadow = 'inset 0 0 0 2px var(--go)';
  return h('div', { class: 'row' }, el);
}
const volumes = () => Object.entries(T.volumes).map(([id, label]) => h('label', { class: 'volume' }, h('span', {}, label), h('input', {
  type: 'range', min: 0, max: 100, step: 5, value: getSettings()[id],
  oninput: (e) => { saveSettings({ [id]: Number(e.target.value) }); updateSound(); },
  onchange: () => { if (id === 'sound') playSound('tap'); },
})));
const facts = (list) => h('dl', { class: 'facts' }, list.map(([name, value]) => [h('dt', { class: 'soft' }, name), h('dd', {}, String(value))]));

function fruitPicture(type) {
  const el = h('canvas', { width: 72, height: 72 });
  drawFruit(el.getContext('2d'), type, 36, 38, 26, readColours());
  return el;
}

async function share(e) {
  const url = location.origin + location.pathname + toLink(state);
  const text = state.mode === 'daily' ? T.shareDaily(dayName(state.day), state.score) : T.shareMaze(state.score);
  const el = e.currentTarget;
  try {
    if (navigator.share) await navigator.share({ text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); el.textContent = T.copied; }
  } catch (err) { /* closed without sharing, or not allowed */ }
}

function recordList() {
  const { best, days, games, fruit, longestSnake, longestTime } = getRecords();
  if (!games) return [h('p', { class: 'soft' }, T.noRecords)];
  const names = Object.entries(best).sort(([a], [b]) => a.localeCompare(b)).map(([key, score]) => {
    const parts = key.split('.');
    const [mode, speed, edges] = parts[0] === 'retro' ? ['retro', '', parts[1]] : parts;
    return T.modes[mode] && [[T.modes[mode], T.speeds[speed], T.edgeNames[edges]].filter(Boolean).join(', '), score];
  }).filter(Boolean);
  const recent = Object.entries(days).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7).map(([day, d]) => [`${T.modes.daily}, ${dayName(day)}`, d.best]);
  return [facts([[T.games, games], [T.fruitEaten, fruit], [T.longestSnake, longestSnake], [T.longestTime, clock(longestTime * 1000)]]),
    names.length + recent.length > 0 && h('h2', { style: 'font-size:1.2rem' }, T.best), facts([...names, ...recent])];
}

const dialogs = {
  pause: () => ({
    title: T.paused,
    body: [mute(), h('div', { class: 'row' }, button(T.how, () => open('how'), 'quiet'), button(T.settings, () => open('settings'), 'quiet'))],
    end: [button(T.menu, () => go('menu'), 'quiet'), button(T.resume, close)],
  }),
  how: () => ({
    title: T.how,
    body: [
      ...(isRetro() ? [h('p', { class: 'left touch-only' }, T.rules.retroTouch), h('p', { class: 'left mouse-only' }, T.rules.retroKeys), h('p', { class: 'left' }, T.rules.retroPoints), h('p', { class: 'left' }, T.rules.edges)] : [
      h('p', { class: 'left touch-only' }, T.rules.touch), h('p', { class: 'left mouse-only' }, T.rules.keys),
      h('div', { class: 'lesson' }, Object.entries(T.fruit).map(([type, words]) => [fruitPicture(type), h('span', {}, words)])),
      h('p', { class: 'left' }, T.rules.combo), h('p', { class: 'left' }, T.rules.edges),
      ]),
    ],
    end: [screen === 'menu' && !getSettings()[lesson()]
      ? button(T.start, () => { saveSettings({ [lesson()]: true }); play(); }) : button(T.close, close, 'quiet')],
  }),
  over: () => ({
    title: state.cause === 'full' ? T.won : T.over,
    body: [
      h('p', { class: 'soft' }, T.causes[state.cause]),
      h('p', { class: 'final', 'aria-label': `${T.score} ${state.score}` }, String(state.score)),
      result.isBest ? h('p', { class: 'new-best' }, T.newBest) : h('p', { class: 'soft' }, `${T.best} ${bestFor(getRecords(), state)}`),
      facts([[T.fruitEaten, state.eaten], [T.longestSnake, state.longest], state.mode === 'retro' ? [T.level, state.pace] : [T.bestCombo, `×${Math.max(1, state.bestCombo)}`], [T.time, clock(state.time)]]),
    ],
    end: [button(T.menu, () => go('menu'), 'quiet'), toLink(state) && button(T.share, share, 'quiet'), button(T.again, play)],
  }),
  settings: () => ({
    title: T.settings,
    body: [
      option(T.language, LANGUAGES, Object.keys(LANGUAGES), language, (id) => { saveSettings({ language: id }); location.reload(); }, screen === 'play' ? 'gone' : ''),
      option(T.theme, T.themes, Object.keys(T.themes), getSettings().theme, (theme) => { saveSettings({ theme }); applyTheme(); render(); }),
      option(T.pad, T.pads, Object.keys(T.pads), getSettings().pad, (id) => { saveSettings({ pad: id }); render(); }, 'touch-only'),
      ...volumes(), mute(),
      ...(screen === 'menu' && Updates.canInstall() ? [button(T.install, () => (Updates.isApple() ? open('install') : Updates.install()))] : []),
    ].filter((el) => !el.classList.contains('gone')), // changing the language reloads, which would end the game
  }),
  install: () => ({ title: T.install, body: [h('p', {}, T.installApple)] }),
  tabs: () => ({ title: T.update, body: [h('p', {}, T.otherTab)] }),
  records: () => ({ title: T.records, body: recordList() }),
  about: () => ({
    title: T.about,
    body: [h('p', {}, T.author), h('div', { class: 'row' }, link(T.profile, PROFILE), link(T.source, REPOSITORY)), button(T.how, () => open('how'), 'quiet'),
      h('p', {}, T.privacy), h('p', {}, T.credits), h('p', {}, T.license), h('p', { class: 'soft' }, T.version(APP_VERSION))],
  }),
};

// ---- Showing it ----

function render() {
  const app = document.getElementById('app');
  document.body.dataset.screen = screen;
  const overlay = document.getElementById('overlay');
  const focused = document.activeElement?.textContent;
  const content = screens[screen]();
  if (app.firstChild !== content) app.replaceChildren(content);
  app.inert = !!dialog;
  if (dialog) {
    const { title, body = [], end = [button(T.close, close, 'quiet')] } = dialogs[dialog]();
    const at = dialog === shown ? overlay.querySelector('.scroll')?.scrollTop : 0;
    overlay.replaceChildren(h('div', { class: 'backdrop' }, h('div', { class: `sheet${dialog === shown ? ' steady' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', {}, title), h('div', { class: 'scroll' }, body), h('div', { class: 'row' }, end))));
    overlay.querySelector('.scroll').scrollTop = at;
  } else overlay.replaceChildren();
  // Redrawing replaces the button that was just used, so hand the focus on.
  const buttons = [...(dialog ? overlay : app).querySelectorAll('button')];
  if (screen === 'play' && !dialog) document.activeElement?.blur();
  else (buttons.find((b) => b.textContent === focused) || (dialog && buttons.at(-1)))?.focus({ preventScroll: true });
  shown = dialog;
  ambience();
  navigation.refresh();
  layout();
}

// Screen kept lit, and music, only while it's really being played.
function ambience() {
  const playing = screen === 'play' && !dialog && waiting !== 'rest';
  keepAwake(playing ? 5 : 0);
  setMusic(playing && state.status !== 'over' && state.mode !== 'retro'); // only beeps there
}

function layout() {
  if (screen === 'play' && state.mode === 'retro') {
    const { paddingLeft, paddingTop } = getComputedStyle(glass);
    retro.resize(glass.clientWidth - parseFloat(paddingLeft) * 2, glass.clientHeight - parseFloat(paddingTop) * 2, state);
    updateHud();
    drawRetro(performance.now());
    wake();
  } else if (screen === 'play') {
    garden.resize(stage.clientWidth, stage.clientHeight, state, 44);
    updateHud();
    garden.draw(state, progress(), performance.now());
    wake();
  } else planDemo();
}

function go(next) { screen = next; dialog = null; if (next === 'play') saved = 0; else state = null; render(); }
function open(next) { dialog = next; render(); }
// Out of a dialog: back to the pause it was opened from, or to the game.
function close() {
  if (screen === 'play' && ['how', 'settings'].includes(dialog)) { open('pause'); return; }
  if (dialog === 'pause' && state.status === 'playing') waiting = 'turn';
  open(null);
}
function pause() { if (screen === 'play' && !dialog && state.status !== 'over') open('pause'); }

// The picture behind it all, drawn again only for a new size or theme.
const scene = document.getElementById('scene');
function paintScene() { drawScene(scene.firstElementChild, innerWidth, innerHeight); }

function applyTheme() {
  const { theme } = getSettings();
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  recolour();
}
function recolour() {
  garden.recolour();
  heroGarden.recolour();
  paintScene();
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--back').trim();
}

const navigation = createNavigation({
  where: () => ({ screen, dialog }),
  act: (action) => { if (action === 'pause') pause(); else if (action === 'menu') go('menu'); else close(); },
});

document.documentElement.lang = language;
openLink();
applyTheme();
preventAccidents();
watchTouches();
startAudio();
onSwipe(playScreen, steer);
onSwipe(retroScreen, steer);
onPad(pad, steer);
new ResizeObserver(() => { if (screen === 'play') layout(); }).observe(stage);
new ResizeObserver(() => { if (screen === 'play') layout(); }).observe(glass);
new ResizeObserver(() => { if (screen === 'menu') planDemo(); }).observe(hero);
new ResizeObserver(paintScene).observe(document.documentElement);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { recolour(); layout(); });
// Not on 'blur', which also fires for a select, the developer tools or a
// click on another window.
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (screen === 'menu') { Updates.lookForUpdate(); playDemo(); } });
for (const type of ['pointerdown', 'pointermove', 'keydown']) document.addEventListener(type, stirDemo, { passive: true });
window.addEventListener('hashchange', () => { openLink(); if (screen === 'menu') render(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (dialog === 'over') go('menu'); else if (dialog) close(); else pause(); return; }
  if (screen !== 'play' || dialog) return;
  const old = state.mode === 'retro';
  const digit = old && /^Digit([1-9])$/.exec(e.code)?.[1];
  const dir = keyDirection(e) || KEYPAD[digit];
  if (dir) { e.preventDefault(); if (!e.repeat) { steer(dir); if (old) holdKey(dir, true); } return; }
  if (e.code === 'Space' || e.code === 'KeyP' || (old && (digit === '5' || e.code === 'Numpad5'))) {
    e.preventDefault();
    if (!e.repeat) { toggleRest(); if (old) holdKey('rest', true); }
  }
});
document.addEventListener('keyup', letKeysGo);
demoUntil = performance.now() + 40000;
Updates.startUpdates(() => { if (screen === 'menu' && (!dialog || dialog === 'settings')) render(); });
render();
document.fonts?.ready.then(() => layout());
