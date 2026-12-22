// Christmas gifting: the event dates, and gift links.
// A gift is just a link. Everything in it (names, note, study minutes) sits after the "#", which browsers never send to a server,
// so notes are only ever seen by people who have the link.
import { byId, type Item } from '../engine/items';
import type { State } from '../state';

/** Christmas boxes can be earned until the end of 5 January (each person's own time). Gifts already sent can always be opened. */
const ENDS = new Date(2027, 0, 6).getTime();
export const LAST_DAY = '5 January';
export const christmasOn = () => Date.now() < ENDS;

export interface Look { fur: string; clothing: string | null; accessory: string | null }
export interface Gift { id: string; to: string; from: string; minutes: number; note: string; look: Look }
export const NAME_MAX = 20, NOTE_MAX = 140;

const clip = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').slice(0, n);
const wears = (id: unknown, series: Item['series']) => { const it = byId(typeof id === 'string' ? id : null); return it?.series === series ? it.id : null; };

export function encodeGift(g: Gift): string {
  const bytes = new TextEncoder().encode(JSON.stringify([1, g.id, g.to, g.from, g.minutes, g.note, g.look.fur, g.look.clothing, g.look.accessory]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeGift(code: string): Gift | null {
  try {
    const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
    if (!Array.isArray(a) || a[0] !== 1) return null;
    const id = clip(a[1], 24), minutes = Math.round(Number(a[4]));
    if (!/^[a-z0-9]{6,24}$/.test(id) || !(minutes > 0 && minutes <= 600)) return null;
    return { id, to: clip(a[2], NAME_MAX) || 'you', from: clip(a[3], NAME_MAX) || 'A friend', minutes, note: clip(a[5], NOTE_MAX),
      look: { fur: wears(a[6], 'fur') ?? 'black-tan', clothing: wears(a[7], 'clothing'), accessory: wears(a[8], 'accessory') } };
  } catch { return null; }
}
export const newGiftId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('');
/** The link to send. /gift is a small page with its own Christmas preview picture for chat apps; it opens the app straight away. */
export const giftUrl = (g: Gift) => `${location.origin}/gift${import.meta.env.DEV ? '.html' : ''}#${encodeGift(g)}`;

// ---------- kept in this browser only (never synced to an account) ----------
const SENT = 'longfocus:gifts-sent', INBOX = 'longfocus:gift-inbox', ME = 'longfocus:gift-from';
const read = <T,>(k: string, none: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? none; } catch { return none; } };
const write = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
/** Gifts this person has made, newest first, so a link can be sent again. */
export const sentGifts = () => read<Gift[]>(SENT, []);
export const saveSent = (g: Gift) => write(SENT, [g, ...sentGifts().filter(x => x.id !== g.id)].slice(0, 20));
export const lastFrom = () => read<string>(ME, '');
export const saveFrom = (n: string) => write(ME, n);
export const inbox = () => read<Gift | null>(INBOX, null);
export const clearInbox = () => write(INBOX, null);

/** Opened from a gift link: keep the gift safe in this browser and tidy the address. */
export function catchGiftLink() {
  const m = location.hash.match(/^#gift=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  const g = decodeGift(m[1]);
  if (g) write(INBOX, g);
}

/** The next box to give or keep, and taking it out of the pile. */
export const takeBox = (s: State) => { s.xmasBoxes.shift(); };
