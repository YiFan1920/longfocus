import { useEffect, useRef, useState } from 'react';
import { cloudEnabled, deleteAccount, renderGoogleButton, signInWithGoogle, signOut, track, useAuth } from '../cloud';
import { rollBox } from '../engine/items';
import { getState, setState, useStore } from '../state';
import { BlindBox } from './BlindBox';
import { Modal, useClosing } from '../screens/Modals';

const GoogleG = () => <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
</svg>;

const SIGNIN_PROMPTED = 'longfocus:signin-prompted';

/** "Save your progress" sign-in pop-up, with the wiggling Accessory blind box as the welcome gift. */
export function SignInSheet({ onClose: done, reason = 'button' }: { onClose: () => void; reason?: 'auto' | 'button' | 'reward' }) {
  const [closing, onClose] = useClosing(done);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Google's own button when it loads; our button (the older sign-in via the Supabase address) if it doesn't.
  const [gis, setGis] = useState<'loading' | 'on' | 'off'>('loading');
  const gRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  useEffect(() => { track('signin_prompt', { reason }); }, [reason]);
  useEffect(() => { if (user) done(); }, [user]); // signed in: close (the welcome gift takes over)
  useEffect(() => {
    let live = true;
    const el = gRef.current;
    if (!el) return;
    renderGoogleButton(el, {
      onStart: () => { setBusy(true); setFailed(false); track('signin_click', { reason, via: 'google_button' }); },
      onError: () => { setBusy(false); setFailed(true); },
    }).then(ok => { if (live) setGis(ok ? 'on' : 'off'); }, () => { if (live) setGis('off'); });
    return () => { live = false; };
  }, []);
  const go = async () => { setBusy(true); track('signin_click', { reason, via: 'redirect' }); try { await signInWithGoogle(); } catch { setBusy(false); } };
  return <Modal onClose={onClose} closing={closing} className="prestudy signin" label="Save your progress">
    <div className="modal-head">
      <div><div className="eyebrow">Your progress</div><h2>Keep Biscuit's wardrobe safe</h2></div>
      <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
    </div>
    <p className="signin-copy">Sign in to save your boxes, outfits and goals, and pick up where you left off on any device.</p>
    <div className="signin-gift">
      <div className="signin-box"><BlindBox height={190} mode="idle" series="accessory" label="A free Accessory Blind Box" /></div>
      <p><b>PS:</b> you'll get a free <b>Accessory Blind Box</b> when you sign in.</p>
    </div>
    <div ref={gRef} className={gis === 'loading' ? 'gis-btn gis-wait' : 'gis-btn'} hidden={gis === 'off' || busy} />
    {gis === 'on' && busy && <p className="gis-busy">Signing you in…</p>}
    {gis === 'off' && <button className="btn btn-light btn-wide google-btn" onClick={go} disabled={busy}><GoogleG />{busy ? 'Opening Google…' : 'Continue with Google'}</button>}
    {failed && <p className="form-error" style={{ textAlign: 'center' }}>Couldn't sign you in. Please try again.</p>}
    <button className="link-btn" onClick={onClose}>Not now</button>
    <p className="fine">By continuing you agree to our <a href="./privacy.html" target="_blank" rel="noopener">privacy policy</a>.</p>
  </Modal>;
}

/** Shown right after the first sign-in (and from the home page chip): open the free box now or later. */
export function WelcomeGift({ onClose: done, onOpen }: { onClose: () => void; onOpen: () => void }) {
  const [closing, onClose] = useClosing(done);
  const open = () => {
    const item = rollBox('accessory', getState().owned);
    setState(s => {
      s.giftBoxes = Math.max(0, (s.giftBoxes ?? 0) - 1);
      s.pending = { series: 'accessory', itemId: item?.id ?? null, minutes: 0 };
      if (item) s.owned.push(item.id);
    });
    track('welcome_gift_opened');
    done(); onOpen();
  };
  return <Modal onClose={onClose} closing={closing} className="prestudy gift-modal" label="Welcome gift">
    <div className="gift-body">
      <div className="eyebrow">Welcome gift</div>
      <h2>Thanks for signing in!</h2>
      <div className="signin-box"><BlindBox height={220} mode="idle" series="accessory" label="A free Accessory Blind Box" /></div>
      <p className="signin-copy">A free Accessory Blind Box is yours. Your progress is now saved.</p>
      <div className="gift-actions">
        <button className="btn btn-dark" onClick={open}>Open it now →</button>
        <button className="btn btn-light" onClick={onClose}>Later</button>
      </div>
    </div>
  </Modal>;
}

function DeleteAccount({ onClose: done }: { onClose: () => void }) {
  const [closing, onClose] = useClosing(done);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async () => { setBusy(true); setErr(''); try { await deleteAccount(); done(); } catch { setBusy(false); setErr("Couldn't delete your account. Check your connection and try again."); } };
  return <Modal onClose={onClose} closing={closing} className="prestudy" label="Delete account">
    <h2>Delete your account?</h2>
    <p style={{ color: 'var(--muted)' }}>This removes your sign-in and everything saved to it: your blind boxes, Biscuit's outfits, goals and study history. It can't be undone.</p>
    {err && <p className="form-error">{err}</p>}
    <div className="gift-actions" style={{ justifyContent: 'flex-end' }}>
      <button className="btn btn-light" onClick={onClose}>Keep my account</button>
      <button className="btn btn-danger" onClick={go} disabled={busy}>{busy ? 'Deleting…' : 'Delete account'}</button>
    </div>
  </Modal>;
}

/** Top-right of the home page: "Save your progress" when signed out, your profile menu when signed in. */
export function AccountCorner({ onSignIn }: { onSignIn: () => void }) {
  const { ready, user, syncing, lastSynced } = useAuth();
  const [menu, setMenu] = useState(false), [del, setDel] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    addEventListener('pointerdown', off); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', esc); };
  }, [menu]);
  if (!cloudEnabled || !ready) return null;
  if (!user) return <div className="account-corner">
    <button className="chip save-btn" onClick={onSignIn}><CloudIcon />Save your progress</button>
    <span className="save-ps">PS: free Accessory Blind Box 🎁</span>
  </div>;
  const meta = user.user_metadata ?? {};
  const name: string = meta.full_name || meta.name || user.email?.split('@')[0] || 'You';
  const pic: string | undefined = meta.avatar_url || meta.picture;
  const initial = name.trim()[0]?.toUpperCase() ?? '?';
  const avatar = (size: number) => pic ? <img className="avatar" src={pic} alt="" width={size} height={size} referrerPolicy="no-referrer" /> : <span className="avatar" style={{ width: size, height: size }}>{initial}</span>;
  return <div className="account-corner" ref={ref}>
    <button className="avatar-btn" onClick={() => setMenu(m => !m)} aria-label="Your profile" aria-expanded={menu}>{avatar(36)}</button>
    {menu && <div className="profile-menu" role="menu">
      <div className="pm-head">{avatar(38)}<div><b>{name}</b><small>{user.email}</small></div></div>
      <div className="pm-status">{syncing ? 'Saving…' : <>✓ Progress saved{lastSynced ? ` · ${ago(lastSynced)}` : ''}</>}</div>
      <button role="menuitem" onClick={() => { setMenu(false); void signOut(); }}>Sign out</button>
      <button role="menuitem" className="danger" onClick={() => { setMenu(false); setDel(true); }}>Delete account…</button>
      <a className="pm-fine" href="./privacy.html" target="_blank" rel="noopener">Privacy policy</a>
    </div>}
    {del && <DeleteAccount onClose={() => setDel(false)} />}
  </div>;
}

/** Shown under the reward card for guests: they now have something worth saving. */
export function SaveNudge({ onSignIn }: { onSignIn: () => void }) {
  const { ready, user } = useAuth();
  if (!cloudEnabled || !ready || user) return null;
  return <div className="save-nudge">
    <span><b>Don't lose it!</b> Save your progress with Google. PS: you'll get a free Accessory Blind Box.</span>
    <button className="btn btn-light" onClick={onSignIn}><CloudIcon />Save your progress</button>
  </div>;
}

/** Home page chip when a free box is waiting. */
export function GiftChip({ onOpen }: { onOpen: () => void }) {
  const n = useStore(s => s.giftBoxes ?? 0);
  if (!n) return null;
  return <button className="gift-chip" onClick={onOpen}>🎁 {n} free blind box{n > 1 ? 'es' : ''} · Open</button>;
}

/** Whether to show the sign-in pop-up on its own: once per visit, at home, for signed-out people. */
export function shouldAutoPrompt() {
  try { if (sessionStorage.getItem(SIGNIN_PROMPTED)) return false; sessionStorage.setItem(SIGNIN_PROMPTED, '1'); } catch { /* ignore */ }
  return true;
}

function CloudIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5H7z" /><path d="M12 15V10m0 0-2.2 2.2M12 10l2.2 2.2" /></svg>;
}
function ago(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  return s < 30 ? 'just now' : s < 3600 ? `${Math.round(s / 60) || 1} min ago` : 'earlier today';
}
