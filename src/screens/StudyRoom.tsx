import { THUMBS } from '../scenes/images';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SERIES, seriesItems, type SeriesId } from '../engine/items';
import { MINUTE_MS, TESTING, getState, logEarlyEnd, remainingMs, setState, useStore, type TimerFont } from '../state';
import { SceneStage } from '../components/SceneStage';
import { GiftIcon, outfitOf } from '../components/pixel';
import { Modal, MoreScenesSoon, useClosing } from './Modals';
import { track } from '../cloud';
import { SCENE_SOUND, armCue, disarmCue, followScene, setSound, stopSound, unlockAudio } from '../audio';
import { AutoHeight } from '../components/AutoHeight';
import { ROOM_COLOURS, colourOf } from '../engine/colours';
import { GlassTimer, TIMER_FONTS, useDigitScale } from '../components/TimerText';
import { useViewport } from '../components/BlindBox';

const TIMER_COLOURS = [
  { id: 'auto', name: 'Auto', hex: '' }, { id: 'glass', name: 'Glass', hex: '' }, { id: 'ink', name: 'Ink', hex: '#1F1C19' }, { id: 'white', name: 'White', hex: '#FFFDF8' },
  { id: 'blush', name: 'Blush', hex: '#E58BA3' }, { id: 'sky', name: 'Sky', hex: '#6E94D6' }, { id: 'butter', name: 'Butter', hex: '#E6B634' }, { id: 'mint', name: 'Mint', hex: '#56A97B' },
];
const mins = (ms: number) => `${Math.max(1, Math.ceil(ms / 60000))} min`;
const fmt = (ms: number) => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60; return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };

const MusicIcon = ({ off, small }: { off?: boolean; small?: boolean }) => <svg width={small ? 12 : 16} height={small ? 12 : 16} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
  <path d="M6 2h8v2H8v7.2A2.6 2.6 0 1 1 6 8.8z" opacity={off ? 0.45 : 1} /><path d="M12 4h2v5.2A2.6 2.6 0 1 1 12 6.8z" opacity={off ? 0.45 : 1} />
  {off && <path d="M2 2.6 3.4 1.2l11.4 11.4-1.4 1.4z" />}</svg>;
const WavesIcon = ({ off }: { off?: boolean }) => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
  <g opacity={off ? 0.45 : 1}><path d="M2 5.5c2-2 4 2 6 0s4 2 6 0" /><path d="M2 10.5c2-2 4 2 6 0s4 2 6 0" /></g>
  {off && <path d="M2.5 2.5 13.5 13.5" />}</svg>;
const LockIcon = () => <svg width="11" height="13" viewBox="0 0 8 10" shapeRendering="crispEdges" fill="currentColor"><path d="M2 0h4v1H2zM1 1h1v3H1zM6 1h1v3H6zM0 4h8v6H0z" /><path d="M3 6h2v2H3z" fill="#1F1C19" /></svg>;

export function StudyRoom({ onFinish, onQuit }: { onFinish: () => void; onQuit: () => void }) {
  const session = useStore(s => s.session)!, eq = useStore(s => s.equipped), roomColour = useStore(s => s.roomColour), tipSeen = useStore(s => s.studyTipSeen), stillScene = useStore(s => s.stillScene), petSeen = useStore(s => s.petTipSeen), tstyle = useStore(s => s.timer), goals = useStore(s => s.goals), owned = useStore(s => s.owned);
  const [now, setNow] = useState(Date.now());
  const [panel, setPanel] = useState<null | 'goals' | 'bg' | 'timer'>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [draft, setDraft] = useState('');
  const dk = useDigitScale();
  const [endClosing, closeEnd] = useClosing(useCallback(() => setConfirmEnd(false), []));
  const { w: vw } = useViewport();
  const paused = session.pausedAt !== null;
  const left = remainingMs(session, now);

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  useEffect(() => { if (left <= 0) onFinish(); }, [left, onFinish]);
  useEffect(() => { document.title = `${fmt(left)} · LongFocus`; return () => { document.title = 'LongFocus'; }; }, [left]);

  const togglePause = () => setState(s => {
    const ss = s.session!; if (ss.pausedAt === null) ss.pausedAt = Date.now(); else { ss.pausedMs += Date.now() - ss.pausedAt; ss.pausedAt = null; }
  });
  const scenes = seriesItems('background').filter(i => i.scene !== 'plain');
  const bgs = scenes.filter(i => owned.includes(i.id));
  const allScenes = scenes.length;
  const [lockTip, setLockTip] = useState<string | null>(null);   // which locked scene's "how to get it" tooltip is showing
  useEffect(() => { if (!lockTip) return; const t = setTimeout(() => setLockTip(null), 3200); return () => clearTimeout(t); }, [lockTip]);
  // First-visit tip: one bubble under the three buttons, with a little pointer up to each of them.
  const showTip = !tipSeen && !panel;
  const toolsRef = useRef<HTMLDivElement>(null);
  const [tails, setTails] = useState<number[]>([]);
  useEffect(() => {
    const el = toolsRef.current;
    if (!showTip || !el) return;
    const measure = () => setTails([...el.querySelectorAll<HTMLElement>('.chip')].map(c => c.offsetLeft + c.offsetWidth / 2));
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [showTip]);
  const open = (p: 'goals' | 'bg' | 'timer') => { setPanel(panel === p ? null : p); if (!tipSeen) setState(s => { s.studyTipSeen = true; }); };
  const done = goals.filter(g => g.done).length;
  const scene = seriesItems('background').find(i => i.id === eq.background)?.scene ?? 'plain';
  const plain = scene === 'plain';
  const colour = colourOf(roomColour), dark = plain && !!colour.dark;
  const anim = paused ? 'Sit (puppy eyes)' : 'Studying';
  // ---------- music + scene sounds: play while studying, fade on pause, crossfade between scenes ----------
  const sound = useStore(s => s.sound);
  const clock = useRef({ t: 0, moving: true });
  useEffect(() => followScene(() => clock.current), []);
  useEffect(() => { setSound({ scene, playing: !paused, music: sound.music, ambience: sound.ambience }); }, [scene, paused, sound.music, sound.ambience]);
  useEffect(() => () => stopSound(), []);
  useEffect(() => {   // after a reload, browsers wait for a first tap before allowing sound
    const tap = () => unlockAudio(); addEventListener('pointerdown', tap); return () => removeEventListener('pointerdown', tap);
  }, []);
  const tune = SCENE_SOUND[scene];
  // the level-up sound is lined up with the end of the timer (re-lined up after a pause)
  const endsAt = session.startedAt + session.minutes * MINUTE_MS + session.pausedMs;
  useEffect(() => { if (paused) disarmCue(); else armCue((endsAt - Date.now()) / 1000); }, [paused, endsAt]);

  return <div className={'room' + (plain ? (dark ? ' light dark' : ' light') : '')} style={plain ? { background: colour.hex } : undefined}>
    <SceneStage scene={scene} outfit={outfitOf(eq)} anim={anim} still={stillScene} glow={dark} clock={clock}
      hint={petSeen ? undefined : 'click me to pet'} onPet={() => { if (!petSeen) setState(s => { s.petTipSeen = true; }); }} />
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className="brand">LongFocus</span>
        <span className={'status glass' + (paused ? ' paused' : '')}><i />{paused ? 'Paused' : 'Studying'}{session.subject ? ` · ${session.subject}` : ''}</span>
      </div>
      <div className="room-tools" ref={toolsRef}>
        <button className={'chip glass' + (panel === 'bg' ? ' active' : '') + (showTip ? ' tip-on' : '')} onClick={() => open('bg')} aria-label="Background">▣ <span className="chip-label">Background</span></button>
        <button className={'chip glass' + (panel === 'timer' ? ' active' : '') + (showTip ? ' tip-on' : '')} onClick={() => open('timer')} aria-label="Timer style">◷ <span className="chip-label">Timer</span></button>
        <button className={'chip glass' + (panel === 'goals' ? ' active' : '') + (showTip ? ' tip-on' : '')} onClick={() => open('goals')} aria-label="Goals">☰ <span className="chip-label">Goals</span>{goals.length ? ` ${done}/${goals.length}` : ''}</button>
        {showTip && <>
          {tails.map((x, i) => <i key={i} className="study-tip-tail" style={{ left: x - 6 }} />)}
          <button className="bubble study-tip" onClick={() => open('bg')}>customise your study session here</button>
        </>}
      </div>
    </div>

    {panel === 'goals' && <AutoHeight className="popover">
      <div className="eyebrow">Study goal</div><h3>Today's Goals</h3>
      {goals.map(g => <label key={g.id} className={'goal' + (g.done ? ' done' : '')}>
        <input type="checkbox" checked={g.done} onChange={() => setState(s => { const x = s.goals.find(q => q.id === g.id)!; x.done = !x.done; })} />
        <span>{g.text}</span><button className="x" onClick={e => { e.preventDefault(); setState(s => { s.goals = s.goals.filter(q => q.id !== g.id); }); }} aria-label={`Remove ${g.text}`}>×</button>
      </label>)}
      <form className="addgoal" onSubmit={e => { e.preventDefault(); if (!draft.trim()) return; setState(s => { s.goals.push({ id: crypto.randomUUID(), text: draft.trim(), done: false }); }); setDraft(''); }}>
        <input className="input" style={{ padding: '9px 12px' }} placeholder="+ Add a task" value={draft} onChange={e => setDraft(e.target.value)} />
      </form>
    </AutoHeight>}

    {panel === 'bg' && <AutoHeight className="popover">
      <div className="pop-head"><div><div className="eyebrow">Study background</div><h3>Change your scene</h3></div>
        <div className="pop-tools">
          {tune && <>
            <button className={'snd-btn' + (sound.music ? ' on' : '')} aria-pressed={sound.music} title={sound.music ? 'Music on' : 'Music off'} aria-label="Music"
              onClick={() => { unlockAudio(); setState(s => { s.sound.music = !s.sound.music; }); }}><MusicIcon off={!sound.music} /></button>
            <button className={'snd-btn' + (sound.ambience ? ' on' : '')} aria-pressed={sound.ambience} title={sound.ambience ? 'Background sounds on' : 'Background sounds off'} aria-label="Background sounds"
              onClick={() => { unlockAudio(); setState(s => { s.sound.ambience = !s.sound.ambience; }); }}><WavesIcon off={!sound.ambience} /></button>
          </>}
          <button className="icon-btn" onClick={() => setPanel(null)} aria-label="Close">×</button>
        </div></div>
      <div className="now-playing">{tune
        ? <><MusicIcon off={!sound.music} small /><span><b>{sound.music ? tune.title : 'Music off'}</b>{sound.ambience ? ' · with room sounds' : ' · room sounds off'}</span></>
        : <span>Plain rooms are quiet. Pick a scene for music and room sounds.</span>}</div>
      <div className="label" style={{ margin: '12px 0 0' }}>Colours <small>Free</small></div>
      <div className="swatches" role="group" aria-label="Plain colour backgrounds">{ROOM_COLOURS.map(c => {
        const on = plain && colour.id === c.id;
        return <button key={c.id} className={'swatch' + (on ? ' on' : '')} style={{ background: c.hex }} title={c.name} aria-label={c.name} aria-pressed={on}
          onClick={() => setState(s => { s.equipped.background = 'plain'; s.roomColour = c.id; })} />;
      })}</div>
      <div className="label" style={{ margin: '16px 0 0' }}>Scenes <small>{bgs.length} of {allScenes}</small></div>
      <div className="bg-grid">{scenes.map(b => {
        const have = owned.includes(b.id), on = eq.background === b.id;
        if (!have) return <button key={b.id} className="bg-tile locked" aria-label={`${b.name} (locked)`} onClick={() => setLockTip(lockTip === b.id ? null : b.id)}>
          <span className="lock-badge" aria-hidden="true"><LockIcon /></span>
          {lockTip === b.id && <span className="lock-tip" role="status">Finish a {SERIES.background.minutes}-min session to win it from a Background Blind Box</span>}
          <img src={THUMBS[b.scene!]} alt="" /><span>{b.name}<small>Locked</small></span></button>;
        return <button key={b.id} className={'bg-tile' + (on ? ' on' : '')} onClick={() => setState(s => { s.equipped.background = b.id; })} aria-pressed={on}>
          {on && <span className="tick">✓</span>}
          <img src={THUMBS[b.scene!]} alt="" /><span>{b.name}<small>{on ? 'In use' : 'Tap to use'}</small></span></button>;
      })}</div>
      {!plain && <label className="toggle-row"><span>Still scene<small>Freeze the room's animation. Biscuit keeps moving.</small></span>
        <input type="checkbox" role="switch" checked={stillScene} onChange={e => setState(s => { s.stillScene = e.target.checked; })} /></label>}
      {bgs.length < allScenes && <div className="bg-note"><GiftIcon series="background" size={20} />More scenes come from 120-min blind boxes. Finish a long study session to earn one.</div>}
      <MoreScenesSoon compact />
    </AutoHeight>}

    {panel === 'timer' && <AutoHeight className="popover">
      <div className="pop-head"><div><div className="eyebrow">Timer</div><h3>Style your timer</h3></div>
        <button className="icon-btn" onClick={() => setPanel(null)} aria-label="Close">×</button></div>
      <div className="label" style={{ margin: '12px 0 8px' }}>Show</div>
      <div className="tseg" role="group" aria-label="Timer display">
        <button aria-pressed={tstyle.showSeconds} onClick={() => setState(s => { s.timer.showSeconds = true; })}>{fmt(left)}</button>
        <button aria-pressed={!tstyle.showSeconds} onClick={() => setState(s => { s.timer.showSeconds = false; })}>{mins(left)}</button>
      </div>
      <div className="label" style={{ margin: '14px 0 8px' }}>Font</div>
      <div className="font-grid">{(Object.keys(TIMER_FONTS) as TimerFont[]).map(id => <button key={id} className={'font-tile tf-' + id} aria-pressed={tstyle.font === id} aria-label={TIMER_FONTS[id].name} title={TIMER_FONTS[id].name}
        onClick={() => setState(s => { s.timer.font = id; })}><span style={{ fontSize: 24 * dk[id].k, transform: `translateY(${dk[id].dy}em)` }}>25:00</span></button>)}</div>
      <div className="label" style={{ margin: '14px 0 8px' }}>Colour</div>
      <div className="swatches" role="group" aria-label="Timer colour">{TIMER_COLOURS.map(c => <button key={c.id} className={'swatch tc-sw-' + c.id + (tstyle.colour === c.id ? ' on' : '')} style={c.hex ? { background: c.hex } : undefined}
        title={c.name} aria-label={c.name} aria-pressed={tstyle.colour === c.id} onClick={() => setState(s => { s.timer.colour = c.id; })} />)}</div>
      <p className="drag-note">Drag the timer to move it.
        {(tstyle.offset.x !== 0 || tstyle.offset.y !== 0) && <button onClick={() => setState(s => { s.timer.offset = { x: 0, y: 0 }; })}>Reset position</button>}</p>
    </AutoHeight>}

    <div className={`timer tf-${tstyle.font} tc-${tstyle.colour}`} aria-live="off" style={(() => { const c = TIMER_COLOURS.find(x => x.id === tstyle.colour); return c?.hex ? { color: c.hex } : undefined; })()}>
      <TimerDrag offset={tstyle.offset}>
        {tstyle.colour === 'glass'
          ? <GlassTimer text={tstyle.showSeconds ? fmt(left) : mins(left)} font={tstyle.font} size={Math.round(Math.max(88, Math.min(190, vw * 0.15)) * dk[tstyle.font].k)} light={plain && !dark} />
          : <span style={{ fontSize: `calc(clamp(88px, 15vw, 190px) * ${dk[tstyle.font].k})`, transform: `translateY(${dk[tstyle.font].dy}em)` }}>{tstyle.showSeconds ? fmt(left) : mins(left)}</span>}
      </TimerDrag>
    </div>
    <div className="room-actions">
      <button className={'btn ' + (plain && !dark ? 'btn-dark' : 'btn-light')} style={{ minWidth: 150 }} onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
      <button className={'btn btn-light' + (plain && !dark ? '' : ' glass')} style={{ minWidth: 150 }} onClick={() => setConfirmEnd(true)}>End session</button>
    </div>
    {TESTING && <div className="test-tools">
      {(tipSeen || petSeen) && <button onClick={() => setState(s => { s.studyTipSeen = false; s.petTipSeen = false; })} title="Testing only: show the first-visit bubbles again">Test · Show tips again</button>}
      <button onClick={onFinish} title="Testing only: finish the session now">Test · Finish now</button>
    </div>}
    <div className="waiting glass"><span className="gift"><GiftIcon series={session.series} size={28} /></span><span>Waiting at the finish<b>{SERIES[session.series].box} · {session.minutes} min</b></span></div>

    {confirmEnd && <Modal onClose={closeEnd} closing={endClosing} className="prestudy" label="End session early">
      <h2 style={{ fontSize: 34 }}>End this session?</h2>
      <p style={{ color: 'var(--muted)' }}>You have {fmt(left)} to go. If you stop now, the {SERIES[session.series].box} stays locked. Biscuit will be right here next time.</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-light" onClick={closeEnd}>Keep studying</button>
        <button className="btn btn-dark" onClick={() => { disarmCue(); track('session_ended_early', { minutes: session.minutes, minutesLeft: Math.ceil(left / 60000) }); setState(s => { const ss = s.session; s.session = null; if (ss) logEarlyEnd(s, ss); }); onQuit(); }}>End session</button>
      </div>
    </Modal>}
  </div>;
}

/** Lets the timer be dragged anywhere in the room; the spot is saved as a fraction of the window so it survives resizing. */
function TimerDrag({ offset, children }: { offset: { x: number; y: number }; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ px: number; py: number; ox: number; oy: number; min: { x: number; y: number }; max: { x: number; y: number } } | null>(null);
  const cur = live ?? { x: offset.x * innerWidth, y: offset.y * innerHeight };
  const down = (e: React.PointerEvent) => {
    const el = ref.current!, room = el.closest('.room')!.getBoundingClientRect(), r = el.getBoundingClientRect();
    const baseL = r.left - cur.x, baseT = r.top - cur.y, pad = 8;
    drag.current = { px: e.clientX, py: e.clientY, ox: cur.x, oy: cur.y,
      min: { x: room.left + pad - baseL, y: room.top + 56 - baseT }, max: { x: room.right - pad - r.width - baseL, y: room.bottom - pad - r.height - baseT } };
    el.setPointerCapture(e.pointerId); setLive(cur);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
    setLive({ x: clamp(d.ox + e.clientX - d.px, d.min.x, d.max.x), y: clamp(d.oy + e.clientY - d.py, d.min.y, d.max.y) });
  };
  const up = () => {
    if (!drag.current || !live) return; drag.current = null;
    const x = live.x / innerWidth, y = live.y / innerHeight;
    setState(s => { s.timer.offset = { x: +x.toFixed(4), y: +y.toFixed(4) }; }); setLive(null);
  };
  return <span ref={ref} className={'timer-drag' + (live ? ' dragging' : '')} style={{ transform: `translate(${cur.x}px, ${cur.y}px)` }}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={e => e.preventDefault()} title="Drag to move the timer">{children}</span>;
}

export function startSession(subject: string, minutes: number, series: SeriesId) {
  track('session_started', { minutes, series, hasSubject: !!subject });
  setState(s => { s.session = { subject, minutes, series, startedAt: Date.now(), pausedAt: null, pausedMs: 0 }; s.lastMinutes = minutes; s.timer.offset = { x: 0, y: 0 }; });   // every new session starts with the timer back in its usual spot
}
export const hasSession = () => !!getState().session;
