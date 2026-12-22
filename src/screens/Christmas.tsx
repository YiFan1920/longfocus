// The Christmas event: a Christmas box for every finished session, to keep or gift, with a letter to write and a letter to open.
import { useEffect, useMemo, useRef, useState } from 'react';
import { rollBox, seriesItems } from '../engine/items';
import { getState, setState, useStore } from '../state';
import { track, useAuth } from '../cloud';
import { BlindBox } from '../components/BlindBox';
import { BiscuitCanvas, GiftIcon, outfitOf } from '../components/pixel';
import { Snow } from '../components/Festive';
import { Letter, type Phase } from '../components/Letter';
import { LAST_DAY, NAME_MAX, christmasOn, clearInbox, giftUrl, inbox, lastFrom, newGiftId, saveFrom, saveSent, sentGifts, takeBox, type Gift, type Look } from '../gifts';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Play phases one after another, calmly. Stops if the screen closes. */
function useSequence() {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return (steps: [number, () => void][]) => { let t = 0; for (const [ms, f] of steps) { t += calm() ? ms / 4 : ms; timers.current.push(window.setTimeout(f, t)); } };
}
/** The part of the screen you can actually see: on phones it shrinks when the keyboard is up. */
function useVisible() {
  const get = () => ({ w: innerWidth, h: visualViewport?.height ?? innerHeight, top: visualViewport?.offsetTop ?? 0 });
  const [v, setV] = useState(get);
  useEffect(() => {
    const f = () => setV(get()), vv = visualViewport;
    addEventListener('resize', f); vv?.addEventListener('resize', f); vv?.addEventListener('scroll', f);
    return () => { removeEventListener('resize', f); vv?.removeEventListener('resize', f); vv?.removeEventListener('scroll', f); };
  }, []);
  return v;
}

/** The snowy evening every Christmas screen shares. The stage is 400 x 590 and scales to fit; `compact` shows only the writing half. */
function Evening({ stage, foot, onClose, compact = false, hill = false, label }: { stage: React.ReactNode; foot: React.ReactNode; onClose?: () => void; compact?: boolean; hill?: boolean; label: string }) {
  const { w, h, top } = useVisible();
  const ref = useRef<HTMLDivElement>(null), [fh, setFh] = useState(150);
  useEffect(() => { const ro = new ResizeObserver(() => setFh(ref.current?.offsetHeight ?? 150)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const room = h - fh - (compact ? 8 : 34), k = Math.max(.3, Math.min(1.25, w / 400, compact ? room / 285 : room / 590));
  return <div className={'evening' + (hill ? ' with-hill' : '')} role="dialog" aria-label={label} style={{ height: h, top }}>
    <Snow />
    {onClose && <button className="icon-btn evening-x" onClick={onClose} aria-label="Close">×</button>}
    <div className="evening-room" style={{ height: h - fh }}><div className="stage" style={{ transform: `translate(-50%, ${compact ? -300 * k + 4 : Math.max(8, (room - 590 * k) / 2 + 22)}px) scale(${k})` }}>{stage}</div></div>
    <div className="evening-foot" ref={ref}>{foot}</div>
  </div>;
}
const Ground = ({ shown, look }: { shown: boolean; look: Look }) => <div className={'ground' + (shown ? ' shown' : '')} aria-hidden={!shown}>
  <div className="ground-hill"><svg viewBox="0 0 2600 1500"><path d="M0 150C400 60 700 110 1080 40S1500 10 1800 60S2300 130 2600 60V1500H0Z" fill="#DCEBEE" /><path d="M0 250C500 150 900 210 1250 170S2000 130 2600 220V1500H0Z" fill="#fff" /></svg></div>
  <div className="ground-box"><BlindBox height={400} mode="float" series="christmas" label="A Christmas Blind Box" /></div>
  <div className="ground-dog"><BiscuitCanvas outfit={outfitOf({ ...look, background: 'plain' })} scale={4} floor={false} anim="Tail wag" auto={false} /></div>
</div>;
const lookOf = (): Look => { const { fur, clothing, accessory } = getState().equipped; return { fur, clothing, accessory: accessory ?? 'christmas-hat' }; };
const xmasLeft = (owned: string[]) => seriesItems('christmas').filter(i => !owned.includes(i.id)).length;

/* ---------- You have a Christmas box: keep it or gift it ---------- */
export function ChristmasBox({ onGift, onOpen, onOdds, onClose }: { onGift: () => void; onOpen: () => void; onOdds: () => void; onClose: () => void }) {
  const boxes = useStore(s => s.xmasBoxes), owned = useStore(s => s.owned), look = useMemo(lookOf, []);
  const left = xmasLeft(owned);
  const keep = () => {
    const item = rollBox('christmas', getState().owned); if (!item) return;
    setState(s => { s.pending = { series: 'christmas', itemId: item.id, minutes: s.xmasBoxes[0] ?? 0 }; s.owned.push(item.id); takeBox(s); });
    onOpen();
  };
  return <Evening label="Your Christmas Blind Box" hill onClose={onClose} stage={<Ground shown look={look} />} foot={<>
    <h1>Your Christmas Blind Box</h1>
    <p>Earned with {boxes[0]} minutes of focus.{boxes.length > 1 ? ` You have ${boxes.length} to give or keep.` : ' Give it to a friend, or keep it for Biscuit.'}</p>
    <div className="evening-actions"><button className="btn btn-gold" onClick={onGift}>Gift it to a friend</button>
      <button className="btn btn-snow" onClick={keep} disabled={!left}>{left ? 'Keep it for Biscuit' : 'You have them all'}</button></div>
    <button className="evening-link" onClick={onOdds}>See what could be inside</button>
  </>} />;
}

/* ---------- Writing the letter ---------- */
const IDEAS = ['Merry Christmas! You\'ve got this, one page at a time.', 'Exams can wait a minute. This one is for you.', 'Thank you for being my study buddy all year.'];
export function WriteGift({ onDone, onStudy }: { onDone: () => void; onStudy: () => void }) {
  const { user } = useAuth();
  const { h, w } = useVisible();
  const look = useMemo(lookOf, []);
  const [phase, setPhase] = useState<Phase>('drift');
  const [to, setTo] = useState(''), [from, setFrom] = useState(() => lastFrom() || String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '').split(' ')[0].slice(0, NAME_MAX));
  const [note, setNote] = useState(''), [caret, setCaret] = useState(0);
  const [gift, setGift] = useState<Gift | null>(null);
  const play = useSequence();
  // An idea types itself out, key by key.
  const typing = useRef(0), [auto, setAuto] = useState(false);
  useEffect(() => () => clearInterval(typing.current), []);
  const typeOut = (text: string) => {
    clearInterval(typing.current); let i = 0; setAuto(true); setNote('');
    typing.current = window.setInterval(() => { i++; setNote(text.slice(0, i)); setCaret(i); if (i >= text.length) { clearInterval(typing.current); setAuto(false); } }, 48);
  };
  const begin = (e: React.FormEvent) => {
    e.preventDefault(); if (!to.trim() || !from.trim()) return;
    (document.activeElement as HTMLElement | null)?.blur(); setTo(to.trim()); setFrom(from.trim()); saveFrom(from.trim());
    play([[250, () => setPhase('open')], [1000, () => setPhase('rise')], [1250, () => setPhase('write')]]);
  };
  const seal = () => {
    clearInterval(typing.current); setAuto(false);
    const g: Gift = { id: newGiftId(), to, from, minutes: getState().xmasBoxes[0] ?? 25, note: note.trim(), look };
    setPhase('fold');
    play([[1500, () => setPhase('tuck')], [1250, () => setPhase('close')], [1150, () => setPhase('pour')], [1900, () => setPhase('press')],
      [1300, () => { setPhase('lift'); saveSent(g); setState(takeBox); }], [1900, () => { setPhase('sealed'); setGift(g); }]]);
  };
  const compact = phase === 'write' && h < 520 && w < 900;
  const foot = phase === 'drift' ? <form className="who" onSubmit={begin}>
      <h1>Who's this gift for?</h1>
      <div className="who-row"><label>To<input value={to} onChange={e => setTo(e.target.value)} maxLength={NAME_MAX} placeholder="Your friend" autoComplete="off" /></label>
        <label>From<input value={from} onChange={e => setFrom(e.target.value)} maxLength={NAME_MAX} placeholder="Your name" autoComplete="given-name" /></label></div>
      <button className="btn btn-gold" disabled={!to.trim() || !from.trim()}>Write the note</button></form>
    : phase === 'write' ? <div className="late">
      {!compact && <div className="ideas">{IDEAS.map((t, i) => <button key={t} onClick={() => typeOut(t)} disabled={auto}>{['Cheer them on', 'Make them smile', 'Say thank you'][i]}</button>)}</div>}
      <button className="btn btn-gold" onClick={seal} disabled={!note.trim() || auto}>Fold it and seal it</button></div>
    : phase === 'sealed' && gift ? <SendIt gift={gift} onDone={onDone} onStudy={onStudy} />
    : <p className="hush" key={phase === 'pour' || phase === 'press' ? 'w' : phase === 'lift' ? 'l' : 'x'}>{phase === 'pour' || phase === 'press' ? 'A little gold wax…' : phase === 'lift' ? 'Sealed.' : '\u00a0'}</p>;
  return <Evening label="Write a Christmas note" hill={phase === 'sealed'} compact={compact} onClose={phase === 'drift' || phase === 'write' ? onDone : undefined} foot={foot}
    stage={<><Ground shown={phase === 'sealed'} look={look} /><Letter phase={phase} to={to} from={from} look={look} note={note} onNote={auto ? undefined : setNote} caret={caret} onCaret={setCaret} /></>} />;
}

/** The sealed gift's buttons: share it with the phone's own menu where there is one, or copy the link. */
function SendIt({ gift, onDone, onStudy }: { gift: Gift; onDone: () => void; onStudy: () => void }) {
  const [copied, setCopied] = useState(false), sent = useRef(false), url = giftUrl(gift);
  const more = useStore(s => s.xmasBoxes.length);
  const log = (via: string) => { if (!sent.current) { sent.current = true; track('gift_sent', { minutes: gift.minutes, via }); } };
  const copy = async () => { try { await navigator.clipboard.writeText(url); } catch { prompt('Copy your gift link:', url); } setCopied(true); log('copy'); };
  const share = async () => { try { await navigator.share({ title: 'A Christmas gift for ' + gift.to, text: `${gift.to}, I studied ${gift.minutes} minutes to get you this 🎁`, url }); log('share'); } catch (e) { if ((e as Error).name !== 'AbortError') void copy(); } };
  const canShare = typeof navigator.share === 'function';
  return <div className="late"><h1>Ready for {gift.to}</h1>
    <p>{copied ? 'Link copied. Paste it in a chat and they can open their gift.' : 'They can open it on any phone or laptop. No account needed.'}</p>
    <div className="evening-actions"><button className="btn btn-gold" onClick={canShare ? share : copy}>{canShare ? `Send to ${gift.to}` : copied ? 'Copied ✓' : 'Copy gift link'}</button>
      {canShare ? <button className="btn btn-snow" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button> : <button className="btn btn-snow" onClick={onDone}>Done</button>}</div>
    <button className="evening-link" onClick={more || !christmasOn() ? onDone : canShare ? onDone : onStudy}>{canShare || more || !christmasOn() ? 'Back home' : 'Study for another box'}</button></div>;
}
/** Send an earlier gift's link again. */
export function ResendGift({ onDone, onStudy }: { onDone: () => void; onStudy: () => void }) {
  const g = useMemo(() => sentGifts()[0], []);
  if (!g) return null;
  return <Evening label="Your gift" hill onClose={onDone} foot={<SendIt gift={g} onDone={onDone} onStudy={onStudy} />}
    stage={<><Ground shown look={g.look} /><Letter phase="sealed" to={g.to} from={g.from} look={g.look} note={g.note} /></>} />;
}

/* ---------- Opening a friend's letter ---------- */
export function ReceiveGift({ gift, onOpen, onDone }: { gift: Gift; onOpen: () => void; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('sealed'), [shown, setShown] = useState(0);
  const claimed = useStore(s => s.giftsClaimed), owned = useStore(s => s.owned);
  const mine = useMemo(() => sentGifts().some(g => g.id === gift.id), [gift.id]);
  const play = useSequence(), text = gift.note, done = phase === 'write' && shown >= text.length;
  useEffect(() => { track('gift_viewed', { minutes: gift.minutes }); }, [gift.id]);
  const open = () => {
    if (phase !== 'sealed') return;
    play([[0, () => setPhase('front')], [1300, () => setPhase('crack')], [900, () => setPhase('open')], [1000, () => setPhase('rise')], [1250, () => setPhase('write')]]);
  };
  // The note types itself, resting a moment at commas and full stops.
  useEffect(() => {
    if (phase !== 'write' || shown >= text.length) return;
    const last = text[shown - 1];
    const t = setTimeout(() => setShown(n => n + 1), shown === 0 ? 1500 : /[.!?\n]/.test(last) ? 420 : last === ',' ? 230 : 58);
    return () => clearTimeout(t);
  }, [phase, shown, text]);
  const used = claimed.includes(gift.id), none = !xmasLeft(owned);
  const unwrap = () => {
    const item = rollBox('christmas', getState().owned); if (!item) return;
    setState(s => { s.pending = { series: 'christmas', itemId: item.id, minutes: gift.minutes, from: gift.from }; s.owned.push(item.id); s.giftsClaimed.push(gift.id); });
    track('gift_opened', { minutes: gift.minutes });
    clearInbox(); onOpen();
  };
  const leave = () => { clearInbox(); onDone(); };
  const foot = phase === 'sealed' ? <><h1>A Christmas gift for {gift.to}</h1><p>from {gift.from}, who studied {gift.minutes} minutes to earn it</p><div className="evening-actions"><button className="btn btn-gold" onClick={open}>Open the letter</button></div></>
    : done ? <div className="late">{mine || used || none
        ? <><p>{mine ? `This is how ${gift.to} will see your gift.` : used ? 'You\'ve already opened this gift.' : 'You already have every Christmas item!'}</p><div className="evening-actions"><button className="btn btn-gold" onClick={leave}>Back home</button></div></>
        : <><p>{gift.from} studied <b>{gift.minutes} minutes</b> to get you this.</p><div className="evening-actions"><button className="btn btn-gold" onClick={unwrap}>Open your gift</button></div></>}</div>
    : phase === 'write' ? <button className="evening-link" onClick={() => setShown(text.length)}>Skip</button> : <p className="hush">&nbsp;</p>;
  return <Evening label={`A Christmas gift from ${gift.from}`} hill={phase === 'sealed'} foot={foot}
    stage={<><Ground shown={phase === 'sealed'} look={gift.look} />
      <Letter phase={phase} to={gift.to} from={gift.from} look={gift.look} note={text} shown={shown}>{phase === 'sealed' && <button className="letter-tap" onClick={open} aria-label="Open the letter" />}</Letter></>} />;
}

/* ---------- Home page ---------- */
export function ChristmasChip({ onBox, onResend, onInbox, onStudy }: { onBox: () => void; onResend: () => void; onInbox: () => void; onStudy: () => void }) {
  const n = useStore(s => s.xmasBoxes.length), waiting = inbox(), sent = sentGifts()[0], on = christmasOn();
  if (!n && !waiting && !on) return null;
  return <div className="xmas-chips">
    {waiting && <button className="xmas-chip strong" onClick={onInbox}><GiftIcon series="christmas" size={20} />A gift from {waiting.from} is waiting</button>}
    {n > 0 ? <button className="xmas-chip strong" onClick={onBox}><GiftIcon series="christmas" size={20} />{n} Christmas box{n > 1 ? 'es' : ''} to keep or gift</button>
      : on && !waiting && <button className="xmas-chip" onClick={onStudy}><GiftIcon series="christmas" size={20} />Finish a session, gift a friend a Christmas box</button>}
    {sent && on && <button className="xmas-link" onClick={onResend}>Send {sent.to}'s gift link again</button>}
  </div>;
}
export const XmasHint = () => christmasOn() ? <div className="hint xmas-hint"><GiftIcon series="christmas" size={18} /><span>Until {LAST_DAY}, every finished session also earns a <b>Christmas Blind Box</b> to keep or gift.</span></div> : null;
