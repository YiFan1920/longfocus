import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOXES, ITEMS, RARITY, SERIES, byId, oddsOf, seriesItems, type BoxId, type Item, type SeriesId } from '../engine/items';
import { setState, useStore } from '../state';
import { BiscuitCanvas, FurSwatch, GiftIcon, ItemArt, outfitOf } from '../components/pixel';
import { BlindBox, useViewport } from '../components/BlindBox';
import { AutoHeight } from '../components/AutoHeight';
import { christmasOn } from '../christmas/gifts';   // XMAS
import { XmasHint } from '../christmas/Christmas';   // XMAS
import { PixelCorners } from '../components/PixelCorners';

/** Closing with a short fade: returns [closing, close]. Pass closing to <Modal> and use close() for every way out. */
export function useClosing(onClose: () => void, ms = 240): [boolean, () => void] {
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => { onClose(); setClosing(false); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms);
  }, [closing, onClose, ms]);
  return [closing, close];
}

export function Modal({ onClose, children, className, label, stacked = false, closing = false }: { onClose: () => void; children: React.ReactNode; className?: string; label: string; stacked?: boolean; closing?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Escape closes only the top pop-up when two are open.
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; const all = document.querySelectorAll('.scrim'); if (all[all.length - 1] === ref.current) onClose(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [onClose]);
  return <div ref={ref} className={'scrim' + (stacked ? ' stacked' : '') + (closing ? ' closing' : '')} onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <AutoHeight className={'modal ' + (className ?? '')} bodyClass="modal-body" role="dialog" aria-modal="true" aria-label={label}>{children}</AutoHeight>
  </div>;
}
const Close = ({ onClick }: { onClick: () => void }) => <button className="icon-btn" onClick={onClick} aria-label="Close">×</button>;
const SERIES_IDS: SeriesId[] = ['accessory', 'clothing', 'fur', 'background'];

/* ---------- Onboarding: two full-screen pages (Figma 01a, 01b) ---------- */
const FLOATERS: { id: string; x: number; y: number; r: number; s: number }[] = [
  { id: 'wizard-hat', x: 20, y: -132, r: -8, s: 62 }, { id: 'christmas-hat', x: -238, y: -72, r: 28, s: 60 },
  { id: 'red-bow', x: -282, y: 36, r: -14, s: 56 }, { id: 'round-glasses', x: 250, y: -76, r: -12, s: 58 },
  { id: 'green-stripe', x: 268, y: 92, r: 9, s: 70 }, { id: 'hot-dog', x: -136, y: 160, r: -4, s: 76 },
];
const PLUSES: [number, number, string][] = [[-176, -84, '#F6C94F'], [140, -96, '#F6C94F'], [-306, -10, '#7EA3E0'], [198, 30, '#F2A0B4']];

const SLIDES = [
  { title: 'Study to earn blind boxes', copy: 'Pick how long you want to focus. Finish the session and a blind box is yours.' },
  { title: 'Open them to dress up Biscuit', copy: 'Every box hides a surprise outfit, accessory, fur colour or scene. Collect the whole series and make Biscuit yours.' },
];

/** Onboarding carousel: slides move sideways (and follow a swipe), with the active dot stretching into a pill. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const { w, h } = useViewport();
  const last = SLIDES.length - 1;
  const go = (n: number) => setI(Math.max(0, Math.min(last, n)));
  // Closing fades the onboarding away to reveal the home page underneath, then removes it.
  const [closing, setClosing] = useState(false);
  const finish = () => {
    if (closing) return;
    setClosing(true);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { setState(s => { s.onboarded = true; }); onDone(); }, calm ? 0 : 650);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const artH = Math.max(200, Math.min(440, h - 430));
  const k = Math.min(artH / 380, (w - 24) / 720);
  const dog = useMemo(() => outfitOf({ fur: 'black-tan', clothing: 'heart-sweater', accessory: 'strawberry-hat', background: 'plain' }), []);

  // Swipe: the slides follow the finger, then settle on the nearest page.
  const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const move = (e: React.PointerEvent) => {
    const s0 = start.current; if (!s0 || s0.id !== e.pointerId) return;
    const dx = e.clientX - s0.x;
    if (drag === null && Math.abs(dx) < 8) return;
    if (drag === null && Math.abs(e.clientY - s0.y) > Math.abs(dx)) { start.current = null; return; }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const edge = (i === 0 && dx > 0) || (i === last && dx < 0);
    setDrag(edge ? dx / 3 : dx);
  };
  const up = () => {
    if (drag !== null) { if (drag < -w * 0.15) go(i + 1); else if (drag > w * 0.15) go(i - 1); }
    start.current = null; setDrag(null);
  };
  const track = { transform: `translateX(calc(${-i * 100}% + ${drag ?? 0}px))`, transition: drag === null ? undefined : 'none' };

  return <div className={'onb' + (closing ? ' closing' : '')} role="dialog" aria-modal="true" aria-roledescription="carousel" aria-label="How LongFocus works">
    <PixelCorners />
    <header className="onb-top"><span className="brand-ink">LongFocus</span><button className="skip" onClick={finish}>Skip</button></header>
    <div className="onb-body" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="onb-viewport">
        <div className="onb-track" style={track}>
          <div className="onb-slide onb-art" style={{ height: artH }} aria-hidden={i !== 0}><BlindBox height={artH} mode="float" label="A LongFocus blind box" /></div>
          <div className="onb-slide onb-art" style={{ height: artH }} aria-hidden={i !== 1}>
            <div style={{ width: 720 * k, height: 380 * k, position: 'relative' }}><div className="dressup" style={{ transform: `scale(${k})` }}>
              <div className="dressup-dog"><BiscuitCanvas outfit={dog} anim="Tail wag" auto={false} scale={8} /></div>
              {FLOATERS.map((f, n) => <div key={f.id} className="floater" style={{ left: 360 + f.x, top: 190 + f.y, '--r': f.r + 'deg', animationDelay: `-${n * 0.7}s` } as React.CSSProperties}>
                <ItemArt item={byId(f.id)!} size={f.s} />
              </div>)}
              {PLUSES.map(([x, y, c], n) => <span key={n} className="plus" style={{ left: 360 + x, top: 190 + y, color: c, animationDelay: `${n * 0.6}s` }}>+</span>)}
            </div></div>
          </div>
        </div>
      </div>
      <div className="dots" role="tablist" aria-label="Pages">
        {SLIDES.map((sl, n) => <button key={n} role="tab" className={n === i ? 'on' : ''} aria-selected={n === i} aria-label={`Page ${n + 1}: ${sl.title}`} onClick={() => go(n)}><i /></button>)}
      </div>
      <div className="onb-viewport">
        <div className="onb-track" style={track}>
          {SLIDES.map((sl, n) => <div key={n} className="onb-slide onb-text" aria-hidden={i !== n}><h1>{sl.title}</h1><p>{sl.copy}</p></div>)}
        </div>
      </div>
      <div className="onb-actions">
        <button className={'btn btn-light onb-back' + (i > 0 ? ' shown' : '')} onClick={() => go(i - 1)} tabIndex={i > 0 ? 0 : -1} aria-hidden={i === 0}>Back</button>
        <button className="btn btn-dark" onClick={() => i < last ? go(i + 1) : finish()}>{i < last ? 'Next' : 'Got it'} <Arrow /></button>
      </div>
    </div>
  </div>;
}
const Arrow = () => <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><path d="M0 4.5h7V0l7 6-7 6V7.5H0z" fill="currentColor" /></svg>;

/* ---------- Series & odds ---------- */
/** Shown wherever backgrounds are listed while the Background series is still small. */
export const MoreScenesSoon = ({ compact = false }: { compact?: boolean }) => <div className={'soon-note' + (compact ? ' compact' : '')}><span aria-hidden="true">✨</span>Stay tuned, more backgrounds coming real soon!</div>;

export function OddsModal({ initial, onClose: done, stacked = false }: { initial: BoxId; onClose: () => void; stacked?: boolean }) {
  const [closing, onClose] = useClosing(done);
  const [s, setS] = useState<BoxId>(initial);
  const owned = useStore(st => st.owned);
  const items = seriesItems(s).filter(i => !i.starter);
  const have = items.filter(i => owned.includes(i.id)).length;
  return <Modal onClose={onClose} className="odds" label={`${BOXES[s].name} series odds`} stacked={stacked} closing={closing}>
    <div className="modal-head">
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><GiftIcon series={s} size={48} />
        <div><div className="eyebrow">{BOXES[s].minutes ? `${BOXES[s].minutes}-min blind box` : 'Limited blind box'} · what could be inside</div><h2>{BOXES[s].name} Series</h2></div></div>
      <Close onClick={onClose} />
    </div>
    {/* XMAS: the Christmas tab */}
    <div className="tabs" role="tablist">{([...(christmasOn() || initial === 'christmas' ? ['christmas'] : []), ...SERIES_IDS] as BoxId[]).map(id => <button key={id} role="tab" aria-selected={id === s} className={id === s ? 'on' : ''} onClick={() => setS(id)}><GiftIcon series={id} size={16} />{BOXES[id].name} {BOXES[id].minutes > 0 && <small>{BOXES[id].minutes}m</small>}</button>)}</div>
    <div className="label" style={{ marginTop: 0 }}>You own {have} of {items.length}<span className="progress">{items.map((_, k) => <i key={k} className={k < have ? 'on' : ''} />)}</span></div>
    <div className="grid">{items.map(it => <OddCard key={it.id} item={it} owned={owned.includes(it.id)} />)}</div>
    {s === 'background' && <MoreScenesSoon />}
    <div className="foot" style={{ justifyContent: 'space-between' }}>
      <small style={{ color: 'var(--muted)', maxWidth: 300 }}>Odds are for the full series. Items you already own are skipped, so every box is something new.</small>
      <button className="btn btn-dark" onClick={onClose}>Got it</button>
    </div>
  </Modal>;
}
function OddCard({ item, owned }: { item: Item; owned: boolean }) {
  const secret = item.rarity === 'secret' && !owned, r = RARITY[item.rarity], pct = oddsOf(item);
  return <div className={'odd-card' + (secret ? ' secret' : '')}>
    {owned && <span className="owned-tick">✓</span>}
    <span className="pill" style={{ background: secret ? '#3A332C' : r.soft, color: secret ? '#F6C94F' : r.colour }}>{r.label}</span>
    <div className="art">{secret ? <span style={{ fontFamily: 'var(--pixel)', fontSize: 40 }}>?</span> : item.series === 'fur' ? <FurSwatch item={item} size={44} /> : <ItemArt item={item} size={56} />}</div>
    <b style={{ fontSize: 13 }}>{secret ? '???' : item.name}</b>
    <div className="pct" style={{ color: secret ? '#F6C94F' : r.colour }}>{pct}%<small>1 in {Math.round(100 / pct)}</small></div>
  </div>;
}

/* ---------- Customize ---------- */
export function Customize({ onClose: done }: { onClose: () => void }) {
  const [closing, onClose] = useClosing(done);
  const eq = useStore(s => s.equipped), owned = useStore(s => s.owned);
  const [tab, setTab] = useState<'clothing' | 'accessory'>('clothing');
  const furs = seriesItems('fur').filter(i => owned.includes(i.id));
  const mine = (s: SeriesId) => ITEMS.filter(i => i.series === s && owned.includes(i.id));   // includes Christmas items
  const list = mine(tab);
  const total = (s: SeriesId) => seriesItems(s).length + mine(s).filter(i => i.set).length;
  const toggle = (it: Item) => setState(s => { const k = it.series as 'clothing' | 'accessory'; s.equipped[k] = s.equipped[k] === it.id ? null : it.id; });
  const wearing = [byId(eq.clothing), byId(eq.accessory)].filter(Boolean) as Item[];
  return <Modal onClose={onClose} className="customize" label="Customize Biscuit" closing={closing}>
    <div className="preview">
      <div className="eyebrow">PREVIEW</div><h2>Biscuit</h2>
      <BiscuitCanvas outfit={outfitOf(eq)} scale={10} />
      <small style={{ color: 'var(--muted)' }}>Wearing</small>
      <div className="wearing">{wearing.length ? wearing.map(w => <span key={w.id}><i style={{ width: 9, height: 9, borderRadius: 2, background: (w.px?.[0]?.[2]) ?? w.trim }} />{w.name}</span>) : <span>Just his fur</span>}</div>
    </div>
    <div className="controls">
      <div className="modal-head"><h2>Customize</h2><Close onClick={onClose} /></div>
      <div className="label">Fur colour <small>{furs.length} of {total('fur')}</small></div>
      <div className="furs">{furs.map(f => <button key={f.id} className={'fur' + (eq.fur === f.id ? ' on' : '')} onClick={() => setState(s => { s.equipped.fur = f.id; })} aria-pressed={eq.fur === f.id}>
        <span className="ring"><FurSwatch item={f} size={34} /></span>{f.name}</button>)}</div>
      <div className="seg" role="tablist">
        {(['clothing', 'accessory'] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'clothing' ? 'Clothing' : 'Accessories'} {mine(t).length}</button>)}
      </div>
      <div className="label">{tab === 'clothing' ? 'Clothing' : 'Accessories'} <small>{list.length} of {total(tab)}</small></div>
      {list.length ? <div className="grid">{list.map(it => {
        const on = eq[it.series as 'clothing' | 'accessory'] === it.id;
        return <button key={it.id} className={'tile' + (on ? ' on' : '')} onClick={() => toggle(it)} aria-pressed={on}>{on && <span className="tick">✓</span>}<ItemArt item={it} size={52} />{it.name}</button>;
      })}</div> : <div className="empty">Nothing here yet. Finish a {SERIES[tab].minutes}-minute session to earn {/^[AEIOU]/.test(SERIES[tab].box) ? 'an' : 'a'} {SERIES[tab].box} and unbox your first {tab === 'clothing' ? 'outfit' : 'accessory'}.</div>}
      <div className="foot"><button className="btn btn-dark" onClick={onClose} style={{ minWidth: 160 }}>Done</button></div>
    </div>
  </Modal>;
}

/* ---------- Pre-study setup ---------- */
export function PreStudy({ onClose: done, onStart, onSeries }: { onClose: () => void; onStart: (subject: string, minutes: number, series: SeriesId) => void; onSeries: (s: SeriesId) => void }) {
  const [closing, onClose] = useClosing(done);
  const owned = useStore(s => s.owned), lastMinutes = useStore(s => s.lastMinutes);
  const [subject, setSubject] = useState('');
  const [series, setSeries] = useState<SeriesId>(SERIES_IDS.find(s => SERIES[s].minutes === lastMinutes) ?? 'clothing');
  const pool = seriesItems(series).filter(i => !i.starter && !owned.includes(i.id)).sort((a, b) => oddsOf(a) - oddsOf(b));
  const complete = pool.length === 0;
  return <Modal onClose={onClose} className="prestudy" label="Set up your study session" closing={closing}>
    <div className="modal-head"><h2>Ready, set, study</h2><Close onClick={onClose} /></div>
    <div className="label">What are you studying today? <small>Optional</small></div>
    <input className="input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Biology – Chapter 5 revision" maxLength={60} autoFocus />
    <div className="label">How long would you like to study?</div>
    <div className="durations">{SERIES_IDS.map(s => {
      const done = seriesItems(s).filter(i => !i.starter).every(i => owned.includes(i.id));
      return <button key={s} className={'dur' + (series === s ? ' on' : '') + (done ? ' done' : '')} onClick={() => setSeries(s)} aria-pressed={series === s}>
        <b>{SERIES[s].minutes}<small>min</small></b><GiftIcon series={s} size={30} /><span style={{ color: SERIES[s].deep }}>{SERIES[s].name}</span>
      </button>;
    })}</div>
    <div className="hint">✦ {complete ? <>You've collected the whole <b>{SERIES[series].name} Series</b>. You can still study for {SERIES[series].minutes} minutes for the focus.</> :
      <>Finish to earn a <b>{SERIES[series].box}</b> with one random {SERIES[series].name.toLowerCase()} item.</>}</div>
    <XmasHint />{/* XMAS */}
    {series === 'background' && <MoreScenesSoon compact />}
    {!complete && <>
      <div className="label">Could be inside <button className="link" onClick={() => onSeries(series)}>See full list →</button></div>
      <div className="peek">{pool.map(it => {
        const secret = it.rarity === 'secret', r = RARITY[it.rarity];
        return <div key={it.id} className={'peek-card' + (secret ? ' secret' : '')}>
          <div className="art">{secret ? <span style={{ fontFamily: 'var(--pixel)', fontSize: 30 }}>?</span> : it.series === 'fur' ? <FurSwatch item={it} size={30} /> : <ItemArt item={it} size={38} />}</div>
          <b>{secret ? '???' : it.name}</b><span className="rar" style={{ color: secret ? '#F6C94F' : r.colour }}>{r.label}</span> <span style={{ color: 'var(--muted)' }}>{oddsOf(it)}%</span>
        </div>;
      })}</div>
    </>}
    <button className="btn btn-dark btn-wide" style={{ marginTop: 18, minHeight: 52 }} onClick={() => onStart(subject.trim(), SERIES[series].minutes, series)}>Start Studying →</button>
  </Modal>;
}

export const ALL_ITEMS = ITEMS;
