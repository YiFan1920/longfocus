// App state, saved in the browser (localStorage). One small store, read with useStore().
import { useSyncExternalStore } from 'react';
import { BOXES, ITEMS, byId, type BoxId, type SeriesId } from './engine/items';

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
/** One study session in the study log. `at` is when it ended. Subjects and ended-early sessions are only saved from the study log update on. */
export interface HistoryEntry { at: number; minutes: number; series: SeriesId; itemId: string | null; subject?: string; early?: boolean }
/** `from`: who sent it, when the box was a Christmas gift. */
export interface Reward { series: BoxId; itemId: string | null; minutes: number; from?: string }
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
  history: HistoryEntry[];
  sound: { music: boolean; ambience: boolean };   // study room music and the scene's background sounds
  giftBoxes: number;            // free blind boxes waiting to be opened (the welcome gift for signing in)
  xmasBoxes: number[];          // XMAS: Christmas boxes to keep or gift: each is the length of the session that earned it
  giftsClaimed: string[];       // XMAS: ids of friends' Christmas gifts already opened (one box per gift)
}

const KEY = 'longfocus:v1';
const starter = ITEMS.filter(i => i.starter).map(i => i.id);
const VERSION = 6;

// Test tools (the 'Finish now' button, ?fast) exist only when running the app locally with `npm run dev`, or on a Vercel
// preview link (a *.vercel.app address other than the live one). Never on longfocus.vercel.app.
export const LIVE_HOST = 'longfocus.vercel.app';
export const PREVIEW_HOST = typeof location !== 'undefined' && location.hostname.endsWith('.vercel.app') && location.hostname !== LIVE_HOST;
export const TESTING = import.meta.env.DEV || PREVIEW_HOST;
const fresh = (): State => ({
  version: VERSION,
  onboarded: false,
  roomColour: 'white',
  studyTipSeen: false,
  stillScene: false,
  petTipSeen: false,
  timer: { font: 'pixel', colour: 'auto', showSeconds: true, offset: { x: 0, y: 0 } },
  owned: [...starter],
  equipped: { fur: 'black-tan', clothing: null, accessory: null, background: 'plain' },
  goals: [],
  session: null,
  pending: null,
  lastMinutes: 50,
  history: [],
  giftBoxes: 0,
  xmasBoxes: [],       // XMAS
  giftsClaimed: [],    // XMAS
  sound: { music: true, ambience: true },
});
export const freshState = fresh;

// Items handed out for testing in older saves. Everyone now starts with no accessories (v4), only the Grand Library scene (v5)
// and only the Black & Tan fur (v6): the rest come from blind boxes.
const OLD_TEST_GRANTS: [number, string[]][] = [[4, ['christmas-hat', 'strawberry-hat', 'red-bow', 'wizard-hat']], [5, ['bus-stop', 'twilight']], [6, ['chestnut', 'cream', 'piebald', 'grey-dapple']]];
/** Take back the old free test items from a save made before they were removed (keeps any that were actually won from a box). */
export function dropTestGrants(s: State): State {
  const v = s.version ?? 1;
  const drop = OLD_TEST_GRANTS.filter(([since]) => v < since).flatMap(([, ids]) => ids);
  if (!drop.length) return s;
  const won = new Set(s.history.map(h => h.itemId));
  const owned = s.owned.filter(id => !drop.includes(id) || won.has(id));
  const accessory = s.equipped.accessory && owned.includes(s.equipped.accessory) ? s.equipped.accessory : null;
  const background = owned.includes(s.equipped.background) ? s.equipped.background : 'plain';
  const fur = owned.includes(s.equipped.fur) ? s.equipped.fur : 'black-tan';
  return { ...s, owned, equipped: { ...s.equipped, accessory, background, fur } };
}

/** An unopened box of a kind that no longer exists (a finished event) can't be shown. Its item is already in the wardrobe, so nothing is lost. */
export const knownBox = (r: Reward | null) => r && r.series in BOXES ? r : null;

/** Bring any saved progress (however old) up to date. */
function normalize(saved: Partial<State> & { version?: number }): State {
  const s = { ...fresh(), ...saved, version: saved.version ?? 1 } as State;
  s.owned = Array.from(new Set([...starter, ...(s.owned ?? []).filter(id => byId(id))]));
  s.history = Array.isArray(s.history) ? s.history : [];
  s.xmasBoxes = Array.isArray(s.xmasBoxes) ? s.xmasBoxes : [];             // XMAS
  s.giftsClaimed = Array.isArray(s.giftsClaimed) ? s.giftsClaimed : [];    // XMAS
  // Saves from before the plain background existed: start them on plain white too.
  if (s.version < 2) { s.equipped.background = 'plain'; s.roomColour = 'white'; }
  Object.assign(s, dropTestGrants(s));
  s.pending = knownBox(s.pending);
  s.timer = { ...fresh().timer, ...s.timer };
  s.sound = { ...fresh().sound, ...s.sound };
  if (!['pixel', 'serif', 'fredoka', 'clean'].includes(s.timer.font)) s.timer.font = 'fredoka';
  s.version = VERSION;
  return s;
}
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    let s = raw ? normalize(JSON.parse(raw)) : fresh();
    s = importMovedProgress(s);
    return s;
  } catch { return fresh(); }
}

/** Progress carried over from the old GitHub Pages address (it redirects here with the save in the address's #). */
function importMovedProgress(s: State): State {
  try {
    const m = location.hash.match(/^#lf-import=([A-Za-z0-9_-]+)$/);
    if (!m) return s;
    history.replaceState(null, '', location.pathname + location.search);
    const json = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
    const old = normalize(JSON.parse(json));
    const fresh_ = s.history.length === 0 && !s.session && s.owned.length <= starter.length;
    if (fresh_) return { ...old, onboarded: true };
    // Both have progress: keep everything from both.
    const seen = new Set<number>();
    return { ...s, owned: Array.from(new Set([...s.owned, ...old.owned])),
      history: [...s.history, ...old.history].filter(h => (seen.has(h.at) ? false : (seen.add(h.at), true))).sort((a, b) => a.at - b.at),
      giftBoxes: Math.max(s.giftBoxes ?? 0, old.giftBoxes ?? 0), onboarded: true };
  } catch { return s; }
}

let state = load();
if (typeof window !== 'undefined') save();   // keep any carried-over progress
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

/** Testing helper (local dev and preview links only): open the app with ?fast to make each study minute last one second. */
export const MINUTE_MS = TESTING && typeof location !== 'undefined' && new URLSearchParams(location.search).has('fast') ? 1000 : 60_000;

export function remainingMs(s: Session, now = Date.now()) {
  const elapsed = (s.pausedAt ?? now) - s.startedAt - s.pausedMs;
  return Math.max(0, s.minutes * MINUTE_MS - elapsed);
}

/** Note a session that was ended early in the study log (no box). Sessions under a minute aren't kept. */
export function logEarlyEnd(s: State, ss: Session, now = Date.now()) {
  const studied = Math.floor(Math.min(ss.minutes * MINUTE_MS, ss.minutes * MINUTE_MS - remainingMs(ss, now)) / MINUTE_MS);
  if (studied < 1) return;
  s.history.push({ at: now, minutes: studied, series: ss.series, itemId: null, early: true, ...(ss.subject.trim() ? { subject: ss.subject.trim().slice(0, 60) } : {}) });
}
