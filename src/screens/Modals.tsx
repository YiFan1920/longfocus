import { useEffect, useMemo, useState } from 'react';
import { ITEMS, RARITY, SERIES, byId, oddsOf, seriesItems, type Item, type SeriesId } from '../engine/items';
import { setState, useStore } from '../state';
import { BiscuitCanvas, FurSwatch, GiftIcon, ItemArt, outfitOf } from '../components/pixel';

export function Modal({ onClose, children, className, label }: { onClose: () => void; children: React.ReactNode; className?: string; label: string }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className={'modal ' + (className ?? '')} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
  </div>;
}
const Close = ({ onClick }: { onClick: () => void }) => <button className="icon-btn" onClick={onClick} aria-label="Close">×</button>;
const SERIES_IDS: SeriesId[] = ['accessory', 'clothing', 'fur', 'background'];

/* ---------- Onboarding: two short slides ---------- */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const eq = useStore(s => s.equipped);
  const showcase = useMemo(() => ['christmas-hat', 'wizard-hat', 'round-glasses', 'bee-costume', 'golden-crown', 'heart-sweater'].map(id => byId(id)!), []);
  const finish = () => { setState(s => { s.onboarded = true; }); onDone(); };
  return <Modal onClose={finish} className="onboard" label="How LongFocus works">
    {i === 0 ? <>
      <h2>Study to earn</h2>
      <p>Pick how long you'll focus. Finish the session and you earn a blind box with a surprise inside.</p>
      <div className="gifts">{SERIES_IDS.map(s => <div key={s}><GiftIcon series={s} size={56} /><span style={{ color: SERIES[s].deep }}>{SERIES[s].minutes} min</span><small style={{ color: 'var(--muted)', fontWeight: 400 }}>{SERIES[s].name}</small></div>)}</div>
    </> : <>
      <h2>Dress up Biscuit</h2>
      <p>Everything you unbox goes into Biscuit's wardrobe: hats, sweaters, fur colours and new rooms to study in.</p>
      <div className="orbit">
        <BiscuitCanvas outfit={outfitOf(eq)} scale={7} floor={false} className="dog" />
        {showcase.map((it, k) => {
          const a = (k / showcase.length) * Math.PI * 2 - Math.PI / 2, r = 46;
          return <div key={it.id} className="it" style={{ left: `calc(50% + ${Math.cos(a) * r}% - 34px)`, top: `calc(50% + ${Math.sin(a) * 40}% - 20px)`, transform: `rotate(${(k % 2 ? 1 : -1) * 8}deg)` }}><ItemArt item={it} size={44} /></div>;
        })}
      </div>
    </>}
    <div className="dots"><i className={i === 0 ? 'on' : ''} /><i className={i === 1 ? 'on' : ''} /></div>
    <button className="btn btn-dark btn-wide" onClick={() => i === 0 ? setI(1) : finish()}>{i === 0 ? 'Next' : "Let's go"} →</button>
  </Modal>;
}

/* ---------- Series & odds ---------- */
export function OddsModal({ initial, onClose }: { initial: SeriesId; onClose: () => void }) {
  const [s, setS] = useState<SeriesId>(initial);
  const owned = useStore(st => st.owned);
  const items = seriesItems(s).filter(i => !i.starter);
  const have = items.filter(i => owned.includes(i.id)).length;
  return <Modal onClose={onClose} className="odds" label={`${SERIES[s].name} series odds`}>
    <div className="modal-head">
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><GiftIcon series={s} size={48} />
        <div><div className="eyebrow">{SERIES[s].minutes}-min blind box · what could be inside</div><h2>{SERIES[s].name} Series</h2></div></div>
      <Close onClick={onClose} />
    </div>
    <div className="tabs" role="tablist">{SERIES_IDS.map(id => <button key={id} role="tab" aria-selected={id === s} className={id === s ? 'on' : ''} onClick={() => setS(id)}><GiftIcon series={id} size={16} />{SERIES[id].name} <small>{SERIES[id].minutes}m</small></button>)}</div>
    <div className="label" style={{ marginTop: 0 }}>You own {have} of {items.length}<span className="progress">{items.map((_, k) => <i key={k} className={k < have ? 'on' : ''} />)}</span></div>
    <div className="grid">{items.map(it => <OddCard key={it.id} item={it} owned={owned.includes(it.id)} />)}</div>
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
export function Customize({ onClose, onSeries }: { onClose: () => void; onSeries: (s: SeriesId) => void }) {
  const eq = useStore(s => s.equipped), owned = useStore(s => s.owned);
  const [tab, setTab] = useState<'clothing' | 'accessory'>('clothing');
  const furs = seriesItems('fur').filter(i => owned.includes(i.id));
  const list = seriesItems(tab).filter(i => owned.includes(i.id));
  const total = (s: SeriesId) => seriesItems(s).length;
  const toggle = (it: Item) => setState(s => { const k = it.series as 'clothing' | 'accessory'; s.equipped[k] = s.equipped[k] === it.id ? null : it.id; });
  const wearing = [byId(eq.clothing), byId(eq.accessory)].filter(Boolean) as Item[];
  return <Modal onClose={onClose} className="customize" label="Customize Biscuit">
    <div className="preview">
      <div className="eyebrow">PREVIEW</div><h2>Biscuit</h2>
      <BiscuitCanvas outfit={outfitOf(eq)} scale={10} />
      <small style={{ color: 'var(--muted)' }}>Wearing</small>
      <div className="wearing">{wearing.length ? wearing.map(w => <span key={w.id}><i style={{ width: 9, height: 9, borderRadius: 2, background: (w.px?.[0]?.[2]) ?? w.trim }} />{w.name}</span>) : <span>Just his fur</span>}</div>
    </div>
    <div className="controls">
      <div className="modal-head"><h2>Customize</h2><Close onClick={onClose} /></div>
      <div className="label">Fur colour <small>{furs.length} of {total('fur')}</small><button className="series-btn" onClick={() => onSeries('fur')}>Series & odds</button></div>
      <div className="furs">{furs.map(f => <button key={f.id} className={'fur' + (eq.fur === f.id ? ' on' : '')} onClick={() => setState(s => { s.equipped.fur = f.id; })} aria-pressed={eq.fur === f.id}>
        <span className="ring"><FurSwatch item={f} size={34} /></span>{f.name}</button>)}</div>
      <div className="seg" role="tablist">
        {(['clothing', 'accessory'] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'clothing' ? 'Clothing' : 'Accessories'} {seriesItems(t).filter(i => owned.includes(i.id)).length}</button>)}
      </div>
      <div className="label">{tab === 'clothing' ? 'Clothing' : 'Accessories'} <small>{list.length} of {total(tab)}</small><button className="series-btn" onClick={() => onSeries(tab)}>Series & odds</button></div>
      {list.length ? <div className="grid">{list.map(it => {
        const on = eq[it.series as 'clothing' | 'accessory'] === it.id;
        return <button key={it.id} className={'tile' + (on ? ' on' : '')} onClick={() => toggle(it)} aria-pressed={on}>{on && <span className="tick">✓</span>}<ItemArt item={it} size={52} />{it.name}</button>;
      })}</div> : <div className="empty">Nothing here yet. Finish a {SERIES[tab].minutes}-minute session to earn a {SERIES[tab].box} and unbox your first {tab === 'clothing' ? 'outfit' : 'accessory'}.</div>}
      <div className="foot"><button className="btn btn-dark" onClick={onClose} style={{ minWidth: 160 }}>Done</button></div>
    </div>
  </Modal>;
}

/* ---------- Pre-study setup ---------- */
export function PreStudy({ onClose, onStart, onSeries }: { onClose: () => void; onStart: (subject: string, minutes: number, series: SeriesId) => void; onSeries: (s: SeriesId) => void }) {
  const owned = useStore(s => s.owned), lastMinutes = useStore(s => s.lastMinutes);
  const [subject, setSubject] = useState('');
  const [series, setSeries] = useState<SeriesId>(SERIES_IDS.find(s => SERIES[s].minutes === lastMinutes) ?? 'clothing');
  const pool = seriesItems(series).filter(i => !i.starter && !owned.includes(i.id)).sort((a, b) => oddsOf(a) - oddsOf(b));
  const complete = pool.length === 0;
  return <Modal onClose={onClose} className="prestudy" label="Set up your study session">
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
