// Local-only persistence in the add-in's own browser storage.
// Pet state is never written into the workbook (that would pollute files
// and can clear Excel's undo history).
import { newStats } from '../engine/progress.js';
import { DEFAULT_SETTINGS } from '../engine/yard.js';

const KEY = 'ergopets.v1';

export function defaultState() {
  return {
    version: 1,
    yard: ['swifty', 'miso', 'capy'],
    custom: [],          // make-your-pet: {id, name, animal, colours:{coat,ears,chest}}
    names: {},           // renamed built-ins
    equipped: {},        // petId -> {head, eyes, neck}
    stats: newStats(),
    settings: { ...DEFAULT_SETTINGS, scene: 'auto', petSize: 1, weather: true, weatherPrecise: false },
    birthdays: {},       // made-up pets: the day they were created
  };
}

export function load(store = safeStorage()) {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    return { ...d, ...s, stats: { ...d.stats, ...s.stats }, settings: { ...d.settings, ...s.settings } };
  } catch {
    return defaultState();
  }
}

export function save(state, store = safeStorage()) {
  try { store?.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function reset(store = safeStorage()) {
  try { store?.removeItem(KEY); } catch { /* ignore */ }
  return defaultState();
}

function safeStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}
