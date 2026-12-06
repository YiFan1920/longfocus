import { THUMBS } from '../scenes/images';
import { useEffect, useState } from 'react';
import { SERIES, seriesItems, type SeriesId } from '../engine/items';
import { getState, remainingMs, setState, useStore } from '../state';
import { SceneStage } from '../components/SceneStage';
import { GiftIcon, outfitOf } from '../components/pixel';
import { Modal } from './Modals';

const fmt = (ms: number) => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60; return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };

export function StudyRoom({ onFinish, onQuit, onSeries }: { onFinish: () => void; onQuit: () => void; onSeries: (s: SeriesId) => void }) {
  const session = useStore(s => s.session)!, eq = useStore(s => s.equipped), goals = useStore(s => s.goals), owned = useStore(s => s.owned);
  const [now, setNow] = useState(Date.now());
  const [panel, setPanel] = useState<null | 'goals' | 'bg'>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [draft, setDraft] = useState('');
  const paused = session.pausedAt !== null;
  const left = remainingMs(session, now);

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  useEffect(() => { if (left <= 0) onFinish(); }, [left, onFinish]);
  useEffect(() => { document.title = `${fmt(left)} · LongFocus`; return () => { document.title = 'LongFocus'; }; }, [left]);

  const togglePause = () => setState(s => {
    const ss = s.session!; if (ss.pausedAt === null) ss.pausedAt = Date.now(); else { ss.pausedMs += Date.now() - ss.pausedAt; ss.pausedAt = null; }
  });
  const bgs = seriesItems('background').filter(i => owned.includes(i.id));
  const done = goals.filter(g => g.done).length;
  const scene = seriesItems('background').find(i => i.id === eq.background)?.scene ?? 'library';

  return <div className="room">
    <SceneStage scene={scene} outfit={outfitOf(eq)} anim={paused ? 'Sit (puppy eyes)' : 'Studying'} />
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className="brand">LongFocus</span>
        <span className={'status glass' + (paused ? ' paused' : '')}><i />{paused ? 'Paused' : 'Studying'}{session.subject ? ` · ${session.subject}` : ''}</span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className={'chip glass' + (panel === 'bg' ? ' active' : '')} onClick={() => setPanel(panel === 'bg' ? null : 'bg')}>▣ Background</button>
        <span className="chip glass">◷ {session.minutes} min</span>
        <button className={'chip glass' + (panel === 'goals' ? ' active' : '')} onClick={() => setPanel(panel === 'goals' ? null : 'goals')}>☰ Goals {goals.length ? `${done}/${goals.length}` : ''}</button>
      </div>
    </div>

    {panel === 'goals' && <div className="popover">
      <div className="eyebrow">Study goal</div><h3>Today's Goals</h3>
      {goals.map(g => <label key={g.id} className={'goal' + (g.done ? ' done' : '')}>
        <input type="checkbox" checked={g.done} onChange={() => setState(s => { const x = s.goals.find(q => q.id === g.id)!; x.done = !x.done; })} />
        <span>{g.text}</span><button className="x" onClick={e => { e.preventDefault(); setState(s => { s.goals = s.goals.filter(q => q.id !== g.id); }); }} aria-label={`Remove ${g.text}`}>×</button>
      </label>)}
      <form className="addgoal" onSubmit={e => { e.preventDefault(); if (!draft.trim()) return; setState(s => { s.goals.push({ id: crypto.randomUUID(), text: draft.trim(), done: false }); }); setDraft(''); }}>
        <input className="input" style={{ padding: '9px 12px' }} placeholder="+ Add a task" value={draft} onChange={e => setDraft(e.target.value)} />
      </form>
    </div>}

    {panel === 'bg' && <div className="popover">
      <div className="eyebrow">Study room</div><h3>Background</h3>
      <div className="bg-grid">{bgs.map(b => <button key={b.id} className={'bg-tile' + (eq.background === b.id ? ' on' : '')} onClick={() => setState(s => { s.equipped.background = b.id; })} aria-pressed={eq.background === b.id}>
        <img src={THUMBS[b.scene!]} alt="" /><span>{b.name}</span></button>)}</div>
      {bgs.length < seriesItems('background').length && <p style={{ fontSize: 12, color: 'var(--muted)', margin: '10px 0 6px' }}>More rooms come from the 120-minute Background Blind Box.</p>}
      <button className="series-btn" onClick={() => onSeries('background')}>Series & odds</button>
    </div>}

    <div className="timer" aria-live="off">{fmt(left)}</div>
    <div className="room-actions">
      <button className="btn btn-light" style={{ minWidth: 150 }} onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
      <button className="btn btn-light glass" style={{ minWidth: 150, color: '#FFF6E6' }} onClick={() => setConfirmEnd(true)}>End session</button>
    </div>
    <div className="waiting glass"><span className="gift"><GiftIcon series={session.series} size={28} /></span><span>Waiting at the finish<b>{SERIES[session.series].box} · {session.minutes} min</b></span></div>

    {confirmEnd && <Modal onClose={() => setConfirmEnd(false)} className="prestudy" label="End session early">
      <h2 style={{ fontSize: 34 }}>End this session?</h2>
      <p style={{ color: 'var(--muted)' }}>You have {fmt(left)} to go. If you stop now, the {SERIES[session.series].box} stays locked. Biscuit will be right here next time.</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-light" onClick={() => setConfirmEnd(false)}>Keep studying</button>
        <button className="btn btn-dark" onClick={() => { setState(s => { s.session = null; }); onQuit(); }}>End session</button>
      </div>
    </Modal>}
  </div>;
}

export function startSession(subject: string, minutes: number, series: SeriesId) {
  setState(s => { s.session = { subject, minutes, series, startedAt: Date.now(), pausedAt: null, pausedMs: 0 }; s.lastMinutes = minutes; });
}
export const hasSession = () => !!getState().session;
