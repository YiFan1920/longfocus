import { THUMBS } from '../scenes/images';
import { useEffect, useState } from 'react';
import { SERIES, seriesItems, type SeriesId } from '../engine/items';
import { getState, remainingMs, setState, useStore } from '../state';
import { SceneStage } from '../components/SceneStage';
import { BiscuitCanvas, GiftIcon, outfitOf } from '../components/pixel';
import { Modal } from './Modals';
import { ROOM_COLOURS, colourOf } from '../engine/colours';

const fmt = (ms: number) => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60; return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };

export function StudyRoom({ onFinish, onQuit }: { onFinish: () => void; onQuit: () => void }) {
  const session = useStore(s => s.session)!, eq = useStore(s => s.equipped), roomColour = useStore(s => s.roomColour), tipSeen = useStore(s => s.studyTipSeen), goals = useStore(s => s.goals), owned = useStore(s => s.owned);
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
  const bgs = seriesItems('background').filter(i => owned.includes(i.id) && i.scene !== 'plain');
  const allScenes = seriesItems('background').filter(i => i.scene !== 'plain').length;
  const open = (p: 'goals' | 'bg') => { setPanel(panel === p ? null : p); if (!tipSeen) setState(s => { s.studyTipSeen = true; }); };
  const done = goals.filter(g => g.done).length;
  const scene = seriesItems('background').find(i => i.id === eq.background)?.scene ?? 'plain';
  const plain = scene === 'plain';
  const colour = colourOf(roomColour), dark = plain && !!colour.dark;
  const anim = paused ? 'Sit (puppy eyes)' : 'Studying';

  return <div className={'room' + (plain ? (dark ? ' light dark' : ' light') : '')} style={plain ? { background: colour.hex } : undefined}>
    {plain ? <div className="plain-dog"><BiscuitCanvas outfit={outfitOf(eq)} anim={anim} auto={false} scale={11} /></div>
      : <SceneStage scene={scene} outfit={outfitOf(eq)} anim={anim} />}
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className="brand">LongFocus</span>
        <span className={'status glass' + (paused ? ' paused' : '')}><i />{paused ? 'Paused' : 'Studying'}{session.subject ? ` · ${session.subject}` : ''}</span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className={'chip glass' + (panel === 'bg' ? ' active' : '')} onClick={() => open('bg')}>▣ Background</button>
        <span className="chip glass">◷ {session.minutes} min</span>
        <button className={'chip glass' + (panel === 'goals' ? ' active' : '')} onClick={() => open('goals')}>☰ Goals {goals.length ? `${done}/${goals.length}` : ''}</button>
      </div>
    </div>

    {!tipSeen && !panel && <button className="bubble study-tip" onClick={() => open('bg')}>set your scene &amp; goals here</button>}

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
      <div className="pop-head"><div><div className="eyebrow">Study background</div><h3>Change your scene</h3></div>
        <button className="icon-btn" onClick={() => setPanel(null)} aria-label="Close">×</button></div>
      <div className="label" style={{ margin: '12px 0 0' }}>Colours <small>Free</small></div>
      <div className="swatches" role="group" aria-label="Plain colour backgrounds">{ROOM_COLOURS.map(c => {
        const on = plain && colour.id === c.id;
        return <button key={c.id} className={'swatch' + (on ? ' on' : '')} style={{ background: c.hex }} title={c.name} aria-label={c.name} aria-pressed={on}
          onClick={() => setState(s => { s.equipped.background = 'plain'; s.roomColour = c.id; })} />;
      })}</div>
      <div className="label" style={{ margin: '16px 0 0' }}>Your scenes <small>{bgs.length}</small></div>
      <div className="bg-grid">{bgs.map(b => <button key={b.id} className={'bg-tile' + (eq.background === b.id ? ' on' : '')} onClick={() => setState(s => { s.equipped.background = b.id; })} aria-pressed={eq.background === b.id}>
        {eq.background === b.id && <span className="tick">✓</span>}
        <img src={THUMBS[b.scene!]} alt="" /><span>{b.name}<small>{eq.background === b.id ? 'In use' : 'Tap to use'}</small></span></button>)}</div>
      {bgs.length < allScenes && <div className="bg-note"><GiftIcon series="background" size={20} />More scenes come from 120-min blind boxes. Finish a long study session to earn one.</div>}
    </div>}

    <div className="timer" aria-live="off">{fmt(left)}</div>
    <div className="room-actions">
      <button className={'btn ' + (plain && !dark ? 'btn-dark' : 'btn-light')} style={{ minWidth: 150 }} onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
      <button className={'btn btn-light' + (plain && !dark ? '' : ' glass')} style={{ minWidth: 150 }} onClick={() => setConfirmEnd(true)}>End session</button>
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
