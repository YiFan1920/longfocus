// The study log: a till receipt of everything studied, printed by a little LongFocus printer.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ITEMS, RARITY, SERIES, byId, seriesItems, type SeriesId } from '../engine/items';
import { useStore, type HistoryEntry } from '../state';
import { BiscuitStill, ItemArt, outfitOf } from '../components/pixel';
import { PixelCorners } from '../components/PixelCorners';
import { track } from '../cloud';

type Range = 'week' | 'month' | 'all';
interface View { range: Range; offset: number }   // offset: how many weeks / months back (0 = now)

const DAY = 86_400_000;
const SHOW = 5;   // sessions shown before "Print N more"
const WD = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const WD_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SERIES_ORDER: SeriesId[] = ['accessory', 'clothing', 'fur', 'background'];

const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const mondayOf = (t: number) => { const d = new Date(dayStart(t)); return addDays(d.getTime(), -((d.getDay() + 6) % 7)); };
const wd = (t: number) => (new Date(t).getDay() + 6) % 7;
const fmtDur = (m: number) => { const h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
const fmtDay = (t: number) => { const d = new Date(t); return `${WD[wd(t)]} ${d.getDate()} ${MON[d.getMonth()]}`; };
const subjectKey = (s?: string) => s?.trim().toLowerCase() ?? '';

/** Everything the receipt shows for one view. */
function compute(view: View, history: HistoryEntry[], now: number) {
  const today = dayStart(now);
  let start = 0, end = Infinity;
  if (view.range === 'week') { start = addDays(mondayOf(now), -7 * view.offset); end = addDays(start, 7); }
  if (view.range === 'month') { const d = new Date(now); start = new Date(d.getFullYear(), d.getMonth() - view.offset, 1).getTime(); end = new Date(d.getFullYear(), d.getMonth() - view.offset + 1, 1).getTime(); }
  const entries = history.filter(h => h.at >= start && h.at < end).sort((a, b) => b.at - a.at);
  const total = entries.reduce((a, h) => a + h.minutes, 0);
  const sum = (a: number, b: number) => entries.filter(h => h.at >= a && h.at < b).reduce((x, h) => x + h.minutes, 0);

  // Bars: days of the week, weeks of the month, or the last 6 months.
  let bars: { label: string; value: number; future: boolean; current: boolean }[] = [];
  if (view.range === 'week') bars = Array.from({ length: 7 }, (_, i) => { const d = addDays(start, i); return { label: WD[i][0], value: sum(d, addDays(d, 1)), future: d > today, current: d === today }; });
  else if (view.range === 'month') {
    for (let w = mondayOf(start); w < end; w = addDays(w, 7)) {
      const a = Math.max(w, start), b = Math.min(addDays(w, 7), end);
      bars.push({ label: `${new Date(a).getDate()}–${new Date(b - 1).getDate()}`, value: sum(a, b), future: a > today, current: today >= a && today < b });
    }
  } else {
    const d = new Date(now);
    for (let i = 5; i >= 0; i--) { const a = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime(), b = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime(); bars.push({ label: MON[new Date(a).getMonth()][0] + MON[new Date(a).getMonth()].slice(1).toLowerCase(), value: history.filter(h => h.at >= a && h.at < b).reduce((x, h) => x + h.minutes, 0), future: false, current: i === 0 }); }
  }
  const daysSoFar = view.range === 'all' ? 0 : Math.max(1, Math.round((Math.min(end, addDays(today, 1)) - start) / DAY));
  const avg = view.range === 'all' ? `${fmtDur(bars.reduce((a, b) => a + b.value, 0))} in 6 months` : `avg ${Math.round(total / daysSoFar)} min / day`;

  // Minutes per day, for the stamp card, streaks and best day.
  const perDay = new Map<number, number>();
  for (const h of history) perDay.set(dayStart(h.at), (perDay.get(dayStart(h.at)) ?? 0) + h.minutes);
  let streak = 0;
  for (let d = perDay.has(today) ? today : addDays(today, -1); perDay.has(d); d = addDays(d, -1)) streak++;
  let longest = 0, run = 0, prev = 0;
  for (const d of [...perDay.keys()].sort((a, b) => a - b)) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; longest = Math.max(longest, run); prev = d; }

  // Stamp card: the month this view is in (the current month for All time).
  const cardRef = view.range === 'all' ? now : Math.min(end - 1, now);
  const cm = new Date(cardRef), cardStart = new Date(cm.getFullYear(), cm.getMonth(), 1).getTime();
  const daysInMonth = new Date(cm.getFullYear(), cm.getMonth() + 1, 0).getDate();
  const card = Array.from({ length: daysInMonth }, (_, i) => { const d = addDays(cardStart, i), m = perDay.get(d) ?? 0; return { date: i + 1, level: m === 0 ? 0 : m < 30 ? 1 : m < 90 ? 2 : 3, future: d > today, today: d === today }; });
  const cardDaysSoFar = card.filter(c => !c.future).length, cardStudied = card.filter(c => c.level > 0).length;

  // Little wins.
  const wins: string[] = [];
  let best = 0, bestDay = 0;
  for (const [d, m] of perDay) if (d >= start && d < end && m > best) { best = m; bestDay = d; }
  if (best) wins.push(`Best day: ${view.range === 'week' ? WD_LONG[wd(bestDay)] : `${new Date(bestDay).getDate()} ${MON_LONG[new Date(bestDay).getMonth()].slice(0, 3)}`}, ${best} min`);
  if (longest > 1) wins.push(`Longest streak: ${longest} days`);
  const subj = new Map<string, { name: string; min: number }>();
  for (const h of entries.length ? entries : history) { const k = subjectKey(h.subject); if (!k) continue; const s = subj.get(k) ?? { name: h.subject!.trim(), min: 0 }; s.min += h.minutes; subj.set(k, s); }
  const fav = [...subj.values()].sort((a, b) => b.min - a.min)[0];
  if (fav) wins.push(`Favourite subject: ${fav.name[0].toUpperCase() + fav.name.slice(1)}`);
  if (history.length >= 3) {
    const when = [0, 0, 0, 0];   // morning, afternoon, evening, night
    for (const h of history) { const hr = new Date(h.at - h.minutes * 60_000).getHours(); when[hr >= 5 && hr < 12 ? 0 : hr >= 12 && hr < 17 ? 1 : hr >= 17 && hr < 22 ? 2 : 3] += h.minutes; }
    wins.push(`You study most ${['in the morning', 'in the afternoon', 'in the evening', 'at night'][when.indexOf(Math.max(...when))]}`);
  }

  const earliest = history.reduce((a, h) => Math.min(a, h.at), Infinity);
  const earned = [...new Set(entries.filter(h => h.itemId).map(h => h.itemId!))].map(byId).filter(Boolean).reverse();
  let title = 'ALL TIME';
  if (view.range === 'week') { const a = new Date(start), b = new Date(end - 1); title = a.getMonth() === b.getMonth() ? `WEEK OF ${a.getDate()} – ${b.getDate()} ${MON[b.getMonth()]}` : `WEEK OF ${a.getDate()} ${MON[a.getMonth()]} – ${b.getDate()} ${MON[b.getMonth()]}`; }
  if (view.range === 'month') { const a = new Date(start); title = `${MON_LONG[a.getMonth()].toUpperCase()} ${a.getFullYear()}`; }

  return {
    entries, total, bars, avg, streak, card, cardFirstWd: wd(cardStart), cardName: MON_LONG[cm.getMonth()].toUpperCase(), cardDaysSoFar, cardStudied,
    wins, earned, title, canBack: view.range !== 'all' && earliest < start, canForward: view.offset > 0,
    sessions: entries.length, boxes: entries.filter(h => !h.early && h.itemId).length,
  };
}

const RECEIPT_ICON = <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1h14v17l-2.3-1.6L11.3 18 9 16.4 6.7 18 4.3 16.4 2 18z" fill="#FFFDF8" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M5 5.5h8M5 8.5h8M5 11.5h5" stroke="currentColor" strokeWidth="1.6" /></svg>;
export function StudyLogButton({ onOpen }: { onOpen: () => void }) {
  return <button className="btn btn-light log-open" onClick={onOpen}>{RECEIPT_ICON}Study log</button>;
}

function Paw({ style }: { style?: React.CSSProperties }) {
  return <svg className="paw" width="28" height="28" viewBox="0 0 28 28" style={style} aria-hidden="true"><g fill="currentColor"><ellipse cx="14" cy="18.5" rx="6.5" ry="5.5" /><ellipse cx="6" cy="11" rx="2.6" ry="3.3" /><ellipse cx="11" cy="6.5" rx="2.6" ry="3.3" /><ellipse cx="17" cy="6.5" rx="2.6" ry="3.3" /><ellipse cx="22" cy="11" rx="2.6" ry="3.3" /></g></svg>;
}
const PAW_OPACITY = [0, 0.3, 0.6, 1];
const TILT = [-12, 8, -6, 14, 0];

function Barcode({ seed }: { seed: number }) {
  const bars = useMemo(() => { let s = seed * 9301 + 49297; return Array.from({ length: 40 }, () => { s = (s * 9301 + 49297) % 233280; return 1 + Math.floor(s / 233280 * 3); }); }, [seed]);
  let x = 0;
  return <svg className="barcode" width="140" height="46" viewBox="0 0 140 46" aria-hidden="true">{bars.map((w, i) => { const r = <rect key={i} x={x} width={w} height="46" />; x += w + 2; return r; })}</svg>;
}

export function StudyLog({ onClose }: { onClose: () => void }) {
  const history = useStore(s => s.history), owned = useStore(s => s.owned), eq = useStore(s => s.equipped);
  const [view, setView] = useState<View>({ range: 'week', offset: 0 });
  const [printKey, setPrintKey] = useState(0);
  const [tearing, setTearing] = useState(false);
  const [flip, setFlip] = useState(0);   // stepping to another week or month: same receipt, new numbers, a little swing
  const [fresh, setFresh] = useState(true);   // true while this receipt is newly printed (stamps wait for the paper)
  const [printing, setPrinting] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const now = useMemo(() => Date.now(), [printKey]);
  const d = useMemo(() => compute(view, history, now), [view, history, now]);
  const timer = useRef<number | undefined>(undefined);
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => { track('study_log_opened', { sessions: history.length }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPrinting(true); const t = setTimeout(() => setPrinting(false), reduced ? 0 : 1750); return () => clearTimeout(t); }, [printKey, reduced]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);

  // Switching view: the old receipt tears off, then a new one prints.
  const go = (next: View) => {
    if (tearing || (next.range === view.range && next.offset === view.offset)) return;
    if (next.range === view.range) { setView(next); setExpanded(false); setFresh(false); setFlip(f => f + 1); return; }
    setTearing(true);
    timer.current = window.setTimeout(() => { setView(next); setExpanded(false); setTearing(false); setFresh(true); setPrintKey(k => k + 1); }, reduced ? 0 : 420);
  };

  const shown = expanded ? d.entries : d.entries.slice(0, SHOW);
  const groups: { day: number; items: HistoryEntry[] }[] = [];
  for (const h of shown) { const day = dayStart(h.at); const g = groups[groups.length - 1]; if (g?.day === day) g.items.push(h); else groups.push({ day, items: [h] }); }
  const max = Math.max(1, ...d.bars.map(b => b.value));
  const stampDelay = (i: number) => ({ animationDelay: `${(fresh ? 1.8 : 0.15) + i * 0.04}s` });
  const nowD = new Date(now);
  const hr = nowD.getHours() % 12 || 12, stamp = `${fmtDay(now)} ${nowD.getFullYear()} · ${hr}:${String(nowD.getMinutes()).padStart(2, '0')} ${nowD.getHours() < 12 ? 'AM' : 'PM'}`;
  const total = ITEMS.filter(i => !i.set || owned.includes(i.id)).length;   // limited Christmas items only count once you own them
  const left = SERIES_ORDER.map(s => ({ s, n: seriesItems(s).filter(i => !i.starter && !owned.includes(i.id)).length }));
  const noun = view.range === 'week' ? 'week' : view.range === 'month' ? 'month' : 'time';

  return <main className="study-log">
    <PixelCorners />
    <button className="btn btn-light log-back" onClick={onClose}>← Home</button>
    <header className="log-head">
      <h1>Your study log</h1>
      <p>Every minute you spent with Biscuit.</p>
      <div className="log-tabs" role="tablist">
        {(['week', 'month', 'all'] as Range[]).map(r => <button key={r} role="tab" aria-selected={view.range === r} className={view.range === r ? 'on' : ''} onClick={() => go({ range: r, offset: 0 })}>{r === 'all' ? 'All time' : r[0].toUpperCase() + r.slice(1)}</button>)}
      </div>
    </header>

    <div className="log-layout">
      <aside className="log-side left">
        <figure className="polaroid"><span className="tape" style={{ background: '#E0A82E99' }} />
          <div className="photo"><BiscuitStill outfit={outfitOf(eq)} scale={4} /></div>
          <figcaption>study buddy, {MON_LONG[nowD.getMonth()].slice(0, 3)} {nowD.getFullYear()}</figcaption>
        </figure>
        <div className="sticky mint"><span className="tape" style={{ background: '#E58BA399' }} />
          <h3>Still to collect</h3>
          {left.map(({ s, n }) => <p key={s}>{SERIES[s].name === 'Fur colour' ? 'Fur colours' : SERIES[s].name === 'Background' ? 'Scenes' : SERIES[s].name === 'Accessory' ? 'Accessories' : SERIES[s].name} · {n ? `${n} left` : 'all done ✓'}</p>)}
        </div>
      </aside>

      <section className="log-center">
        <div className="printer"><span className="brand-ink">LongFocus</span><i className={'led' + (printing ? ' blink' : '')} /><span className="slot" /></div>
        <div className={'paper-clip' + (tearing ? ' tearing' : '') + (printing ? '' : ' settled')} key={printKey + ':' + flip}>
          <article className={'receipt' + (printing ? ' printing' : '')} aria-label={`Study receipt, ${d.title.toLowerCase()}`}>
            <div className="r-head">
              <b className="r-shop">LONGFOCUS STUDY CO.</b>
              <em>Biscuit's study receipt</em>
              <span>{stamp}</span>
              <span>RECEIPT #{String(history.length).padStart(4, '0')}</span>
              <div className="r-period">
                {view.range !== 'all' && <button aria-label={`Previous ${view.range}`} disabled={!d.canBack} onClick={() => go({ ...view, offset: view.offset + 1 })}>‹</button>}
                <b>{d.title}</b>
                {view.range !== 'all' && <button aria-label={`Next ${view.range}`} disabled={!d.canForward} onClick={() => go({ ...view, offset: view.offset - 1 })}>›</button>}
              </div>
              <span>CUSTOMER: YOU & BISCUIT</span>
            </div>
            <hr />
            <div className="r-total"><span>TOTAL STUDIED</span><b>{fmtDur(d.total)}</b></div>
            <Row k="SESSIONS" v={String(d.sessions)} />
            <Row k="BOXES EARNED" v={String(d.boxes)} />
            <Row k="DAY STREAK" v={`${d.streak} DAY${d.streak === 1 ? '' : 'S'}`} blue />
            <hr />
            <div className="r-label"><b>{view.range === 'week' ? 'THIS WEEK' : view.range === 'month' ? 'WEEK BY WEEK' : 'LAST 6 MONTHS'}</b><span>{d.avg}</span></div>
            <div className="r-bars">
              {d.bars.map((b, i) => <div key={i} className={'bar' + (b.current ? ' now' : '') + (b.future ? ' future' : '')}>
                <small>{b.value ? (view.range === 'all' ? fmtDur(b.value) : b.value) : ''}</small>
                <i style={{ height: b.future || !b.value ? 4 : Math.max(6, Math.round(b.value / max * 100)) }} />
                <span>{b.label}</span>
              </div>)}
            </div>
            <hr />
            <div className="r-label"><b>{d.cardName} STAMP CARD</b><span>{d.cardStudied} of {d.cardDaysSoFar} days</span></div>
            <div className="stamp-card">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <span key={'h' + i} className="wd">{x}</span>)}
              {Array.from({ length: d.cardFirstWd }, (_, i) => <span key={'b' + i} />)}
              {d.card.map((c, i) => <span key={c.date} className={'cell' + (c.future ? ' future' : '') + (c.today ? ' today' : '')}>
                <small>{c.date}</small>
                {c.level > 0 && <Paw style={{ opacity: PAW_OPACITY[c.level], rotate: TILT[c.date % 5] + 'deg', ...stampDelay(i) }} />}
              </span>)}
            </div>
            <div className="legend">LESS {[1, 2, 3].map(l => <Paw key={l} style={{ opacity: PAW_OPACITY[l] }} />)} MORE</div>
            <hr />
            <div className="r-label"><b>SESSIONS</b></div>
            {groups.length === 0 && <p className="r-empty">NO SESSIONS THIS {noun.toUpperCase()} YET.<br />START ONE AND IT'LL PRINT HERE.</p>}
            {groups.map(g => <Fragment key={g.day}>
              <span className="r-day">{fmtDay(g.day)}</span>
              {g.items.map((h, i) => { const item = byId(h.itemId); const rare = item && item.rarity !== 'regular'; return <div key={h.at + ':' + i} className={'r-session' + (h.early ? ' early' : '')}>
                <div className="line"><b>{h.subject || 'Study session'}</b><i /><b>{h.minutes} MIN</b></div>
                <div className="reward"><span className="dot" style={{ background: h.early ? '#C9C0B3' : SERIES[h.series].colour }} />
                  {h.early ? 'ended early · no box' : item ? <>{SERIES[h.series].name} box → {item.name}</> : <>{SERIES[h.series].name} box · series complete</>}
                  {rare && <span className="rar" style={{ background: RARITY[item.rarity].colour }}>★ {RARITY[item.rarity].label.toUpperCase()}</span>}
                </div>
              </div>; })}
            </Fragment>)}
            {!expanded && d.entries.length > SHOW && <button className="print-more" onClick={() => setExpanded(true)}>↓ PRINT {d.entries.length - SHOW} MORE SESSION{d.entries.length - SHOW === 1 ? '' : 'S'}</button>}
            <hr />
            <div className="r-label"><b>EARNED THIS {noun === 'time' ? 'FAR' : noun.toUpperCase()}</b><span>{d.earned.length ? `${d.earned.length} new` : ''}</span></div>
            {d.earned.length ? <div className="stickers">{d.earned.map((it, i) => <span key={it!.id} className="sticker" title={it!.name} style={{ rotate: [3, -3, 5, -2, 4][i % 5] + 'deg', ...stampDelay(i + 6) }}><ItemArt item={it!} size={it!.series === 'background' ? 30 : 34} /></span>)}</div>
              : <p className="r-empty">NOTHING YET. FINISH A SESSION TO WIN A BOX.</p>}
            <div className="r-label small"><span>COLLECTION</span><b>{owned.length} / {total}</b></div>
            <div className="pips">{Array.from({ length: total }, (_, i) => <i key={i} className={i < owned.length ? 'on' : ''} />)}</div>
            <hr className="solid" />
            <div className="r-foot">
              <em>Thank you for studying!</em>
              <span>{d.total ? 'BISCUIT IS VERY PROUD OF YOU' : 'BISCUIT IS SAVING YOU A SEAT'}</span>
              <Barcode seed={d.total + history.length} />
              <small>* {String(history.length).padStart(4, '0')} · {d.total} MIN *</small>
            </div>
          </article>
        </div>
      </section>

      <aside className="log-side right">
        <div className="sticky butter"><span className="tape" style={{ background: '#7A5AC899' }} />
          <h3>Little wins</h3>
          {d.wins.length ? d.wins.map(w => <p key={w}>· {w}</p>) : <p>Your first wins will show up here.</p>}
        </div>
      </aside>
    </div>
  </main>;
}

function Row({ k, v, blue }: { k: string; v: string; blue?: boolean }) {
  return <div className="r-row"><span>{k}</span><i /><b className={blue ? 'blue' : ''}>{v}</b></div>;
}
