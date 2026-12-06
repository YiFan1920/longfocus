import { THUMBS } from '../scenes/images';
import { useMemo, useState } from 'react';
import { RARITY, SERIES, byId, oddsOf, rollBox, seriesItems, type SeriesId } from '../engine/items';
import { getState, setState, useStore } from '../state';
import { BiscuitCanvas, GiftIcon, ItemArt, outfitOf } from '../components/pixel';

const CONF = ['#F2A0B4', '#F6C94F', '#7CC08F', '#7EA3E0'];
function Confetti() {
  const bits = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ left: Math.random() * 100, delay: -Math.random() * 8, dur: 6 + Math.random() * 6, c: CONF[i % 4] })), []);
  return <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} style={{ left: b.left + '%', background: b.c, animationDelay: b.delay + 's', animationDuration: b.dur + 's' }} />)}</div>;
}

/** Called when the timer reaches zero: roll the blind box now, so refreshing can't re-roll it. */
export function completeSession() {
  const s = getState().session; if (!s) return;
  const item = rollBox(s.series, getState().owned);
  setState(st => {
    st.session = null;
    st.pending = { series: s.series, itemId: item?.id ?? null, minutes: s.minutes };
    if (item) st.owned.push(item.id);
    st.history.push({ at: Date.now(), minutes: s.minutes, series: s.series, itemId: item?.id ?? null });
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
  const p = useStore(s => s.pending)!, eq = useStore(s => s.equipped);
  const [phase, setPhase] = useState<'idle' | 'shake' | 'burst'>('idle');
  const open = () => { if (phase !== 'idle') return; setPhase('shake'); setTimeout(() => setPhase('burst'), 1100); setTimeout(onRevealed, 1700); };
  return <div className="celebrate"><div className="opening">
    <h1>Opening your {SERIES[p.series].box}…</h1>
    <p style={{ color: 'var(--muted)' }}>Biscuit is so excited he can't sit still.</p>
    <button className={'box3d ' + (phase === 'shake' ? 'shake' : phase === 'burst' ? 'burst' : '')} onClick={open} aria-label="Tap the box to open it">
      <div className="face top" /><div className="face side" />
      <div className="face front">
        <span className="tag">BLIND BOX</span><span className="series">{SERIES[p.series].name} series</span>
        <span className="title">LongFocus</span>
        <div className="dog"><BiscuitCanvas outfit={outfitOf({ ...eq, accessory: 'red-bow' })} anim="Tail wag" auto={false} scale={5} floor={false} /></div>
      </div>
    </button>
    <span className="chip">{phase === 'idle' ? 'Tap the box to tear it open' : 'Here it comes…'}</span>
  </div></div>;
}

export function Reveal({ onDone }: { onDone: () => void }) {
  const p = useStore(s => s.pending)!, eq = useStore(s => s.equipped);
  const item = byId(p.itemId)!;
  const r = RARITY[item.rarity], odds = oddsOf(item);
  const finish = (equip: boolean) => {
    setState(s => {
      if (equip) { if (item.series === 'fur') s.equipped.fur = item.id; else if (item.series === 'background') s.equipped.background = item.id; else s.equipped[item.series] = item.id; }
      s.pending = null;
    });
    onDone();
  };
  const lucky = { regular: 'A lovely find!', rare: 'A Rare find!', super: 'Super Rare! Wow!', secret: 'The Secret item!!' }[item.rarity];
  return <div className="celebrate"><Confetti /><div className="reveal">
    <h1>You got something new!</h1>
    <div className="card">
      <div className="rays" /><div className="glow" /><div className="ground" />
      <div className="head"><span><span className="tag">BLIND BOX</span> <span style={{ fontFamily: 'var(--serif)', fontSize: 18, marginLeft: 6 }}>LongFocus</span></span>
        <span className="name">{item.name}<small>{SERIES[item.series].name} series · {r.label} · 1 in {Math.round(100 / odds)}</small></span></div>
      <div className="art">{item.series === 'fur' ? <BiscuitCanvas outfit={outfitOf({ ...eq, fur: item.id })} anim="Tail wag" auto={false} scale={8} floor={false} />
        : item.series === 'background' ? <img src={THUMBS[item.scene!]} alt={item.name} /> : <ItemArt item={item} size={160} fill />}</div>
      <div className="fine">© LONGFOCUS · STUDY BUDDY COLLECTION</div>
    </div>
    <p style={{ color: 'var(--muted)', margin: 0 }}>{lucky} The {item.name} is now in your {item.series === 'background' ? 'rooms' : 'wardrobe'}.</p>
    <div style={{ display: 'flex', gap: 12 }}>
      <button className="btn btn-dark" style={{ minWidth: 150 }} onClick={() => finish(true)}>{item.series === 'background' ? 'Use Now' : 'Equip Now'}</button>
      <button className="btn btn-light" style={{ minWidth: 150 }} onClick={() => finish(false)}>Maybe Later</button>
    </div>
  </div></div>;
}

export const unownedCount = (s: SeriesId) => seriesItems(s).filter(i => !i.starter && !getState().owned.includes(i.id)).length;
