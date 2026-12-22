// Accounts, cloud saves and usage tracking (Supabase).
// Everything here is optional: without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the app works exactly as before (browser-only saves, no tracking).
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { PREVIEW_HOST, dropTestGrants, freshState, getState, knownBox, replaceState, setState, subscribe, type State } from './state';

// The project URL and publishable key are public by design (the database rules in supabase/schema.sql keep data safe).
// Accept the address in any form people copy it in (e.g. ".../rest/v1/"): Supabase needs just the project root.
const url = (import.meta.env.VITE_SUPABASE_URL || 'https://qsqsgfneorioqaitxlvf.supabase.co').trim().replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, '');
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_g-mNheBQafkjYeAC30uWyA_2pFCiWrs').trim();
// Off when running locally (so testing doesn't count as real usage); add ?cloud to the address to switch it on.
const local = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !new URLSearchParams(location.search).has('cloud');
// Always off on Vercel preview links, where the test tools are on: test boxes must never reach a real account.
// Also off on test preview links, unless ?cloud is in the address (to try real sign-in there).
const previewCloud = typeof location !== 'undefined' && new URLSearchParams(location.search).has('cloud');
export const cloudEnabled = !!(url && key && !local && (!PREVIEW_HOST || previewCloud));
// Supabase's library is large, so it loads in the background once the app is already on screen.
let supabase: SupabaseClient | null = null;
const client: Promise<SupabaseClient | null> = cloudEnabled
  ? import('@supabase/supabase-js').then(m => (supabase = m.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }))).catch(() => null)
  : Promise.resolve(null);

// ---------- who's signed in ----------
interface AuthState { ready: boolean; user: User | null; syncing: boolean; lastSynced: number | null }
let auth: AuthState = { ready: !cloudEnabled, user: null, syncing: false, lastSynced: null };
const authSubs = new Set<() => void>();
const setAuth = (p: Partial<AuthState>) => { auth = { ...auth, ...p }; authSubs.forEach(f => f()); };
export function useAuth() {
  return useSyncExternalStore(cb => { authSubs.add(cb); return () => { authSubs.delete(cb); }; }, () => auth);
}

// ---------- usage tracking (guests and signed-in people) ----------
const DEVICE_KEY = 'longfocus:device';
function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, id); }
    return id;
  } catch { return crypto.randomUUID(); }
}
/** Record a usage event. Fire-and-forget: never blocks or breaks the app. */
export function track(name: string, props: Record<string, unknown> = {}) {
  if (!cloudEnabled) return;
  const row = { device_id: deviceId(), user_id: auth.user?.id ?? null, name, props };
  void client.then(c => c?.from('events').insert(row)).then(() => {}, () => {});
}

// ---------- sign in / out / delete ----------
// Google's own sign-in button: the sign-in starts on this site, so Google's pop-up names longfocus.vercel.app
// instead of the Supabase project address. Google hands us an ID token, which Supabase turns into a session.
// The client ID is public by design (it's visible in every Google sign-in link).
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '727087119791-0pod8f4tkdrjgtqlab7q0tojgrscdpnd.apps.googleusercontent.com').trim();
interface Gis { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } }
let gis: Promise<Gis | null> | null = null;
function loadGis(): Promise<Gis | null> {
  return gis ??= new Promise(res => {
    const w = window as unknown as { google?: Gis };
    if (w.google?.accounts?.id) return res(w.google);
    const fail = () => { gis = null; res(null); };
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => (w.google?.accounts?.id ? res(w.google) : fail());
    s.onerror = fail;
    document.head.appendChild(s);
    setTimeout(() => { if (!w.google?.accounts?.id) fail(); }, 8000);
  });
}
async function sha256hex(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}
/** Draw Google's sign-in button into `el`. Resolves false when it can't (blocked script, old browser): use signInWithGoogle then. */
export async function renderGoogleButton(el: HTMLElement, opts: { onStart: () => void; onError: () => void }): Promise<boolean> {
  if (!cloudEnabled || !GOOGLE_CLIENT_ID || !crypto?.subtle) return false;
  const g = await loadGis();
  if (!g || !el.isConnected) return false;
  // A one-time code ties Google's token to this sign-in: Google gets the hashed version, Supabase checks the original.
  const raw = crypto.randomUUID() + crypto.randomUUID();
  const nonce = await sha256hex(raw);
  g.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID, nonce, ux_mode: 'popup', auto_select: false, itp_support: true,
    callback: async ({ credential }: { credential: string }) => {
      opts.onStart();
      const c = await client;
      const res = c ? await c.auth.signInWithIdToken({ provider: 'google', token: credential, nonce: raw }) : null;
      if (!res || res.error) opts.onError();
    },
  });
  g.accounts.id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: Math.max(200, Math.min(400, Math.round(el.clientWidth))) });
  return true;
}
/** Fallback: the older sign-in that goes through the Supabase address. */
export async function signInWithGoogle() {
  const c = await client; if (!c) return;
  await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
}
export async function signOut() {
  if (!supabase) return;
  await flush();
  track('sign_out');
  await supabase.auth.signOut();
  // Progress is safe in the account; this browser goes back to a fresh guest (who has already seen the onboarding).
  replaceState({ ...freshState(), onboarded: true });
}
export async function deleteAccount() {
  if (!supabase || !auth.user) return;
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  track('account_deleted');
  await supabase.auth.signOut();
  replaceState({ ...freshState(), onboarded: true });
}

// ---------- cloud save ----------
/** Bring browser progress and account progress together (first sign-in on a device, or a second device). */
export function merge(local: State, cloud: State | null): State {
  if (!cloud) return local;
  cloud = dropTestGrants(cloud);
  const owned = Array.from(new Set([...cloud.owned, ...local.owned]));
  const seen = new Set<number>();
  const history = [...cloud.history, ...local.history].filter(h => (seen.has(h.at) ? false : (seen.add(h.at), true))).sort((a, b) => a.at - b.at);
  return {
    ...local, ...cloud,
    owned, history,
    session: local.session ?? cloud.session,
    pending: local.pending ?? knownBox(cloud.pending),
    onboarded: local.onboarded || cloud.onboarded,
    giftBoxes: Math.max(local.giftBoxes ?? 0, cloud.giftBoxes ?? 0),
    xmasBoxes: (local.xmasBoxes ?? []).length >= (cloud.xmasBoxes ?? []).length ? local.xmasBoxes ?? [] : cloud.xmasBoxes,   // XMAS
    giftsClaimed: Array.from(new Set([...(cloud.giftsClaimed ?? []), ...(local.giftsClaimed ?? [])])),   // XMAS
    version: Math.max(local.version, cloud.version),
  };
}

let timer = 0;
let unsub: (() => void) | null = null;
async function push() {
  if (!supabase || !auth.user) return;
  setAuth({ syncing: true });
  const { error } = await supabase.from('profiles').update({ state: getState(), updated_at: new Date().toISOString() }).eq('id', auth.user.id);
  setAuth({ syncing: false, lastSynced: error ? auth.lastSynced : Date.now() });
}
async function flush() { if (timer) { clearTimeout(timer); timer = 0; await push(); } }

async function startSync(user: User) {
  if (!supabase) return;
  const { data } = await supabase.from('profiles').select('state').eq('id', user.id).maybeSingle();
  replaceState(merge(getState(), (data?.state as State | null) ?? null));
  await push();
  unsub?.();
  unsub = subscribe(() => { clearTimeout(timer); timer = window.setTimeout(() => { timer = 0; void push(); }, 1500); });
  // Welcome gift: a free Accessory blind box, once per account (the server keeps track).
  const { data: gift } = await supabase.rpc('claim_welcome_gift');
  if (gift === true) { setState(s => { s.giftBoxes = (s.giftBoxes ?? 0) + 1; }); track('welcome_gift'); }
}

/** Call once at start-up. */
export function initCloud() {
  track('app_open', { signedIn: false });
  if (!cloudEnabled) return;
  void client.then(c => { if (c) listen(c); else setAuth({ ready: true }); });
  addEventListener('pagehide', () => { void flush(); });
}
function listen(c: SupabaseClient) {
  let syncedFor: string | null = null;
  c.auth.onAuthStateChange((event, session) => {
    const user = session?.user ?? null;
    setAuth({ ready: true, user });
    if (user && syncedFor !== user.id) {
      syncedFor = user.id;
      if (event === 'SIGNED_IN') track('sign_in');
      setTimeout(() => void startSync(user), 0); // outside the auth callback, as Supabase recommends
    }
    if (!user) { syncedFor = null; unsub?.(); unsub = null; }
  });
}
