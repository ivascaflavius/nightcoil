// settings.js
// Everything saved in the browser goes through here, under one prefix: other
// apps share this github.io address and its storage.

import { EDGES, MODES, RETRO, SPEEDS } from './rules.js';
import { cleanRecords, fromOldGame } from './records.js';

const SETTINGS = 'nightcoil.settings.v1';
const RECORDS = 'nightcoil.records.v1';
// The game used to be called Snake. What was saved then is still read, until
// something newer is saved under the new name.
const OLD = { [SETTINGS]: 'snake.settings.v1', [RECORDS]: 'snake.records.v1' };
const CHOICES = { theme: ['auto', 'light', 'dark'], pad: ['left', 'right', 'off'], mode: MODES, speed: SPEEDS, edges: EDGES };
const DEFAULTS = {
  theme: 'auto', language: null, sound: 80, music: 40, muted: false,
  pad: 'right', mode: 'classic', speed: 'normal', edges: 'open',
  pace: 5, // Retro's speed level
  explained: false, explainedRetro: false, // the rules were shown before the first game
};

const get = (key) => { try { return globalThis.localStorage?.getItem(key) ?? null; } catch (err) { return null; } };
const set = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* full or blocked: it still works, it just isn't saved */ } };
const latest = (key) => get(key) ?? get(OLD[key]);
const read = (key) => { try { return JSON.parse(latest(key)); } catch (err) { return null; } };

function load() {
  const saved = read(SETTINGS);
  // The first version of the game kept its one sound setting by itself.
  if (!saved || typeof saved !== 'object') return { ...DEFAULTS, muted: get('soundEnabled') === 'false' };
  const all = { ...DEFAULTS, ...saved };
  for (const [name, allowed] of Object.entries(CHOICES)) if (!allowed.includes(all[name])) all[name] = DEFAULTS[name];
  for (const name of ['sound', 'music']) if (!(all[name] >= 0 && all[name] <= 100)) all[name] = DEFAULTS[name];
  if (!(Number.isInteger(all.pace) && all.pace >= 1 && all.pace <= RETRO.levels)) all.pace = DEFAULTS.pace;
  return all;
}

let settings = load();
export const getSettings = () => settings;
export function saveSettings(change) { settings = { ...settings, ...change }; set(SETTINGS, settings); }

let records = latest(RECORDS) === null ? fromOldGame(get) : cleanRecords(read(RECORDS));
export const getRecords = () => records;
export function saveRecords(next) { records = next; set(RECORDS, records); }
