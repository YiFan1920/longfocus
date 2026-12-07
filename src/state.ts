// App state, saved in the browser (localStorage). One small store, read with useStore().
import { useSyncExternalStore } from 'react';
import { ITEMS, byId, type SeriesId } from './engine/items';

export type TimerFont = 'pixel' | 'serif' | 'fredoka' | 'clean';
export interface Goal { id: string; text: string; done: boolean }
export interface Session {
  subject: string;
  minutes: number;
  series: SeriesId;
  startedAt: number;      // ms
  pausedAt: number | null;
  pausedMs: number;        // total time spent paused
}
export interface Reward { series: SeriesId; itemId: string | null; minutes: number }
export interface State {
  version: number;
  onboarded: boolean;
  roomColour: string;           // colour of the Plain background (a ROOM_COLOURS id)
  studyTipSeen: boolean;        // the "set your scene & goals here" bubble in the study room
  stillScene: boolean;
  petTipSeen: boolean;           // Biscuit's "click to pet me" bubble in the study room          // freeze the background scene's animation (Biscuit still moves)
  timer: { font: TimerFont; colour: string; showSeconds: boolean; offset: { x: number; y: number } };  // offset: where the timer was dragged, as a fraction of the window
  owned: string[];
  equipped: { fur: string; clothing: string | null; accessory: string | null; background: string };
  goals: Goal[];
  session: Session | null;
  pending: Reward | null;       // a finished session's blind box, waiting to be opened
  lastMinutes: number;
  history: { at: number; minutes: number; series: SeriesId; itemId: string | null }[];
  giftBoxes: number;            // free blind boxes waiting to be opened (the welcome gift for signing in)
}

const KEY = 'longfocus:v1';
const starter = ITEMS.filter(i => i.starter).map(i => i.id);
const unlocks = () => TESTING_UNLOCKS.filter(id => byId(id));
const VERSION = 4;

// TESTING ONLY: extra items everyone owns until sign-in arrives. Empty this list to turn it off.
// When sign-in lands: give new users a welcome gift (one free blind box) instead. See README 'To do when sign-in is added'.
export const TESTING_UNLOCKS = ['chestnut', 'cream', 'piebald', 'grey-dapple', 'bus-stop', 'twilight'];
export const TESTING = true;   // shows the 'Finish now' test button in the study room
const fresh = (): State => ({
  version: VERSION,
  onboarded: false,
  roomColour: 'white',
  studyTipSeen: false,
  stillScene: false,
  petTipSeen: false,
  timer: { font: 'pixel', colour: 'auto', showSeconds: true, offset: { x: 0, y: 0 } },
  owned: [...starter, ...unlocks()],
  equipped: { fur: 'black-tan', clothing: null, accessory: null, background: 'plain' },
  goals: [],
  session: null,
  pending: null,
  lastMinutes: 50,
  history: [],
  giftBoxes: 0,
});
export const freshState = fresh;

// Accessories handed out for testing before v4. Everyone now starts with none: their first Accessory Blind Box gives the first one.
const OLD_TEST_ACCESSORIES = ['christmas-hat', 'strawberry-hat', 'red-bow', 'wizard-hat'];
/** Take back the old free test accessories from a save made before v4 (keeps any that were actually won from a box). */
export function dropTestAccessories(s: State): State {
  if ((s.version ?? 1) >= 4) return s;
  const won = new Set(s.history.map(h => h.itemId));
  const owned = s.owned.filter(id => !OLD_TEST_ACCESSORIES.includes(id) || won.has(id));
  const accessory = s.equipped.accessory && owned.includes(s.equipped.accessory) ? s.equipped.accessory : null;
  return { ...s, owned, equipped: { ...s.equipped, accessory } };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const saved = JSON.parse(raw);
    const s = { ...fresh(), ...saved, version: saved.version ?? 1 } as State;
    s.owned = Array.from(new Set([...starter, ...s.owned.filter(id => byId(id))]));
    // Saves from before the plain background existed: start them on plain white too.
    if (s.version < 2) { s.equipped.background = 'plain'; s.roomColour = 'white'; }
    s.owned = Array.from(new Set([...s.owned, ...unlocks()]));
    Object.assign(s, dropTestAccessories(s));
    s.timer = { ...fresh().timer, ...s.timer };
    if (!['pixel', 'serif', 'fredoka', 'clean'].includes(s.timer.font)) s.timer.font = 'fredoka';
    s.version = VERSION;
    return s;
  } catch { return fresh(); }
}

let state = load();
const subs = new Set<() => void>();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going in memory */ } }

export function setState(fn: (s: State) => State | void) {
  const draft = structuredClone(state);
  const next = fn(draft) || draft;
  state = next; save(); subs.forEach(f => f());
}
export const getState = () => state;
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => pick(state));
}
export function resetAll() { state = fresh(); save(); subs.forEach(f => f()); }
/** Replace everything at once (used when loading progress from an account). */
export function replaceState(next: State) { state = next; save(); subs.forEach(f => f()); }
/** Listen for any change (used to save progress to the account). */
export function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }

/** Testing helper: open the app with ?fast to make each study minute last one second. */
export const MINUTE_MS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fast') ? 1000 : 60_000;

export function remainingMs(s: Session, now = Date.now()) {
  const elapsed = (s.pausedAt ?? now) - s.startedAt - s.pausedMs;
  return Math.max(0, s.minutes * MINUTE_MS - elapsed);
}
