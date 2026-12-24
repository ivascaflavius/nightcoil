// settings.js
// Everything saved in the browser goes through here, under one prefix: other
// apps share this github.io address and its storage.

import { EDGES, MODES, SPEEDS } from './rules.js';
import { cleanRecords, fromOldGame } from './records.js';

const SETTINGS = 'snake.settings.v1';
const RECORDS = 'snake.records.v1';
const CHOICES = { theme: ['auto', 'light', 'dark'], pad: ['left', 'right', 'off'], mode: MODES, speed: SPEEDS, edges: EDGES };
const DEFAULTS = {
  theme: 'auto', language: null, sound: 80, music: 40, muted: false,
  pad: 'right', mode: 'classic', speed: 'normal', edges: 'open',
  explained: false, // the rules were shown before the first game
};

const get = (key) => { try { return globalThis.localStorage?.getItem(key) ?? null; } catch (err) { return null; } };
const set = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* full or blocked: it still works, it just isn't saved */ } };
const read = (key) => { try { return JSON.parse(get(key)); } catch (err) { return null; } };

function load() {
  const saved = read(SETTINGS);
  // The first version of the game kept its one sound setting by itself.
  if (!saved || typeof saved !== 'object') return { ...DEFAULTS, muted: get('soundEnabled') === 'false' };
  const all = { ...DEFAULTS, ...saved };
  for (const [name, allowed] of Object.entries(CHOICES)) if (!allowed.includes(all[name])) all[name] = DEFAULTS[name];
  for (const name of ['sound', 'music']) if (!(all[name] >= 0 && all[name] <= 100)) all[name] = DEFAULTS[name];
  return all;
}

let settings = load();
export const getSettings = () => settings;
export function saveSettings(change) { settings = { ...settings, ...change }; set(SETTINGS, settings); }

let records = get(RECORDS) === null ? fromOldGame(get) : cleanRecords(read(RECORDS));
export const getRecords = () => records;
export function saveRecords(next) { records = next; set(RECORDS, records); }
