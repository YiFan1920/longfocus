import { useEffect, useMemo, useRef, useState } from 'react';
import { SERIES, byId, rollBox, seriesItems, type SeriesId } from '../engine/items';
import { getState, setState, useStore } from '../state';
import { GiftIcon, outfitOf } from '../components/pixel';
import { BlindBox, useViewport, type BoxMode } from '../components/BlindBox';
import { RewardCard } from '../components/RewardCard';
import { PixelCorners } from '../components/PixelCorners';
import { track } from '../cloud';

const CONF = ['#F2A0B4', '#F6C94F', '#7CC08F', '#7EA3E0'];
function Confetti() {
  const bits = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ left: Math.random() * 100, delay: -Math.random() * 8, dur: 6 + Math.random() * 6, c: CONF[i % 4] })), []);
  return <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} style={{ left: b.left + '%', background: b.c, animationDelay: b.delay + 's', animationDuration: b.dur + 's' }} />)}</div>;
}

/** Called when the timer reaches zero: roll the blind box now, so refreshing can't re-roll it. */
export function completeSession() {
  const s = getState().session; if (!s) return;
  const item = rollBox(s.series, getState().owned);
  track('session_completed', { minutes: s.minutes, series: s.series });
  setState(st => {
    st.session = null;
    st.pending = { series: s.series, itemId: item?.id ?? null, minutes: s.minutes };
    if (item) st.owned.push(item.id);
    st.history.push({ at: Date.now(), minutes: s.minutes, series: s.series, itemId: item?.id ?? null, ...(s.subject.trim() ? { subject: s.subject.trim().slice(0, 60) } : {}) });
  });
}

export function SessionComplete({ onOpen }: { onOpen: () => void }) {
  const p = useStore(s => s.pending)!;
  return <div className="celebrate"><Confetti />
    <div className="done-card">
      <h1>You did it!</h1>
      <p style={{ color: 'var(--muted)' }}>You've completed your {p.minutes}-minute study session.</p>
      <div className="halo"><GiftIcon series={p.series} size={84} /></div>
      <p style={{ fontWeight: 600 }}>{p.itemId ? <>You earned <span style={{ color: SERIES[p.series].deep }}>a {SERIES[p.series].box}</span>!</> : <>You've already collected the whole {SERIES[p.series].name} Series!</>}</p>
      <button className="btn btn-dark btn-wide" onClick={onOpen}>{p.itemId ? 'Open Your Blind Box →' : 'Back home'}</button>
    </div>
  </div>;
}

export function BoxOpening({ onRevealed }: { onRevealed: () => void }) {
  const p = useStore(s => s.pending)!;
  const { w, h } = useViewport();
  const [phase, setPhase] = useState<BoxMode>('idle');
  const [flash, setFlash] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const open = () => {
    if (phase !== 'idle') return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, calm ? ms / 3 : ms));
    setPhase('shake');
    at(950, () => setPhase('open'));
    const it = p.itemId ? byId(p.itemId) : null;
    track('box_opened', { series: p.series, rarity: it?.rarity ?? null, item: p.itemId });
    at(2350, () => setFlash(true));
    at(2750, onRevealed);
  };
  const boxH = Math.max(280, Math.min(660, h - 250, (w - 20) * 660 / 560));
  return <div className="celebrate opening-screen">
    <PixelCorners />
    <div className="spotlight" aria-hidden="true" />
    <div className="opening">
      <div className="caption">
        <h1>Opening your {SERIES[p.series].box}…</h1>
        <p>Biscuit is so excited he can't sit still.</p>
      </div>
      <BlindBox height={boxH} mode={phase} burst series={p.series} onClick={open} label={`Tap to open your ${SERIES[p.series].box}`} />
      <span className={'chip tap-hint' + (phase === 'idle' ? '' : ' gone')}>Tap the box to tear it open</span>
    </div>
    {flash && <div className="flash" aria-hidden="true" />}
  </div>;
}

export function Reveal({ onDone, footer }: { onDone: () => void; footer?: React.ReactNode }) {
  const p = useStore(s => s.pending)!, eq = useStore(s => s.equipped);
  const { w, h } = useViewport();
  const item = byId(p.itemId)!;
  const finish = (equip: boolean) => {
    setState(s => {
      if (equip) { if (item.series === 'fur') s.equipped.fur = item.id; else if (item.series === 'background') s.equipped.background = item.id; else s.equipped[item.series] = item.id; }
      s.pending = null;
    });
    onDone();
  };
  const lucky = { regular: 'A lovely find!', rare: 'A Rare find!', super: 'Super Rare! Wow!', secret: 'The Secret item!!' }[item.rarity];
  const cardW = Math.max(240, Math.min(440, w - 40, (h - 290) * 440 / 560));
  return <div className="celebrate"><PixelCorners /><Confetti /><div className="flash out" aria-hidden="true" /><div className="reveal">
    <h1>You got something new!</h1>
    <RewardCard item={item} outfit={outfitOf({ ...eq, fur: item.series === 'fur' ? item.id : eq.fur })} width={cardW} />
    <p className="reveal-note">{lucky} The {item.name} is now in your {item.series === 'background' ? 'scenes' : 'wardrobe'}.</p>
    <div className="reveal-actions">
      <button className="btn btn-dark" onClick={() => finish(true)}>{item.series === 'background' ? 'Use Now' : 'Equip Now'}</button>
      <button className="btn btn-light" onClick={() => finish(false)}>Maybe Later</button>
    </div>
    {footer}
  </div></div>;
}

export const unownedCount = (s: SeriesId) => seriesItems(s).filter(i => !i.starter && !getState().owned.includes(i.id)).length;
