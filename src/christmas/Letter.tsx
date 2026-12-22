// The Christmas letter: an envelope whose flap swings, a card that slides out and opens, typewritten words, and a gold wax seal.
// Every step is a "phase"; the movement between phases is CSS (see christmas.css), so the same letter plays forwards (writing) and back (reading).
import { useEffect, useLayoutEffect, useRef } from 'react';
import { BiscuitCanvas, outfitOf } from '../components/pixel';
import { PawPrint, PixelTree } from './Festive';
import { NOTE_MAX, type Look } from './gifts';

export type Phase =
  | 'drift'                                  // closed envelope, swaying down
  | 'open' | 'rise' | 'write'                // flap lifts, card slides out, card opens
  | 'fold' | 'tuck' | 'close'                // card folds, slides home, flap shuts
  | 'pour' | 'press' | 'lift'                // gold wax, stamp down, stamp up
  | 'sealed' | 'front' | 'crack';            // leaning on the box; picked up; the seal breaks
const CARD: Record<Phase, 'in' | 'up' | 'out'> = { drift: 'in', open: 'in', rise: 'up', write: 'out', fold: 'up', tuck: 'in', close: 'in', pour: 'in', press: 'in', lift: 'in', sealed: 'in', front: 'in', crack: 'in' };
const FLAP_OPEN: Phase[] = ['open', 'rise', 'write', 'fold', 'tuck'];
const WAX: Partial<Record<Phase, string>> = { pour: 'soft', press: 'soft', lift: 'set', sealed: 'set', front: 'set', crack: 'broken' };

const Wax = ({ half }: { half?: 'l' | 'r' }) => <svg className={'wax-art' + (half ? ' half-' + half : '')} width="104" height="100" viewBox="-52 -50 104 100" aria-hidden="true">
  <path d="M-46 5C-53-21-34-44-11-44C7-53 37-41 44-18C55 0 46 30 25 39C9 53-23 48-34 34C-46 28-44 16-46 5Z" fill="#A87416" />
  <path d="M-43 0C-46-21-31-39-10-40C8-47 32-37 39-16C46 0 39 23 23 32C7 44-20 40-31 29C-40 21-40 11-43 0Z" fill="#E2B03C" />
  <path d="M-33-15C-28-27-17-34-6-35" stroke="#FFF3C4" strokeWidth="5" strokeLinecap="round" fill="none" />
</svg>;

/** Words that land one by one like typewriter keys. With `shown`, the rest of the text keeps its space so lines never jump. */
function Typed({ text, caret, shown }: { text: string; caret?: number; shown?: number }) {
  const chars = Array.from(text), at = shown ?? caret;
  let pos = 0;
  return <>{chars.map((ch, i) => {
    const here = pos; pos += ch.length;
    return <span key={i}>{here === at && <i className="caret" />}<span className={shown !== undefined && here >= shown ? 'k wait' : 'k'}>{ch}</span></span>;
  })}{(at === undefined ? false : at >= pos) && <i className="caret" />}</>;
}

export function Letter({ phase, to, from, look, note, onNote, shown, caret, onCaret, children }: {
  phase: Phase; to: string; from: string; look: Look; note: string;
  onNote?: (v: string) => void; shown?: number; caret?: number; onCaret?: (n: number) => void; children?: React.ReactNode;
}) {
  const area = useRef<HTMLTextAreaElement>(null), base = useRef<HTMLDivElement>(null), good = useRef(note);
  const writing = phase === 'write' && !!onNote;
  useEffect(() => { if (writing) { const t = setTimeout(() => area.current?.focus({ preventScroll: true }), 1250); return () => clearTimeout(t); } area.current?.blur(); }, [writing]);
  // Every key gives the paper a tiny dip, like a real typewriter.
  const n = shown ?? note.length;
  useEffect(() => { if (n && phase === 'write') base.current?.animate([{ translate: '0 1.6px' }, { translate: '0 0' }], { duration: 110, easing: 'ease-out' }); }, [n]);
  // The note must fit the card: undo a key that would push it past the last line.
  useLayoutEffect(() => {
    const a = area.current; if (!a || !onNote) return;
    if (a.scrollHeight > a.clientHeight + 2 && good.current !== note) onNote(good.current); else good.current = note;
  }, [note]);
  const wax = WAX[phase];
  return <div className={`letter p-${phase} card-${CARD[phase]}${FLAP_OPEN.includes(phase) ? ' flap-up' : ''}`}>
    <div className="env">
      <div className="env-back" />
      <div className="env-flap"><svg className="flap-out" width="340" height="140" viewBox="0 0 340 140"><path d="M1 1H339L183 126Q170 137 157 126Z" fill="#FFFAEE" stroke="#E6D8BC" strokeWidth="1.5" /></svg>
        <svg className="flap-in" width="340" height="140" viewBox="0 0 340 140"><defs><pattern id="stripe" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="26" height="26" fill="#FFF3E6" /><rect width="13" height="26" fill="#D9473F" /></pattern></defs>
          <path d="M1 1H339L183 126Q170 137 157 126Z" fill="#FFF9EC" /><path d="M28 2H312L180 106Q170 114 160 106Z" fill="url(#stripe)" /></svg></div>
      <div className="card">
        <div className="card-base" ref={base}>
          <p className="dear"><Typed text={`Dear ${to || '…'},`} /></p>
          <div className="paper">
            <div className="words" aria-hidden={!!onNote}><Typed text={note} shown={shown} caret={writing ? caret ?? note.length : undefined} /></div>
            {onNote && <textarea ref={area} value={note} maxLength={NOTE_MAX} rows={5} spellCheck={false} aria-label="Your note" tabIndex={writing ? 0 : -1}
              onChange={e => { onNote(e.target.value.replace(/\t/g, ' ')); onCaret?.(e.target.selectionStart); }} onSelect={e => onCaret?.(e.currentTarget.selectionStart)} />}
          </div>
          <p className="sign">from {from || '…'}</p>
        </div>
        <div className="card-cover">
          <div className="cover-out"><PixelTree size={8} /></div>
          <div className="cover-in">
            <span className="c-tree" style={{ left: 16, bottom: 22 }}><PixelTree size={5} /></span><span className="c-tree" style={{ right: 14, bottom: 16 }}><PixelTree size={6} /></span>
            <div className="c-dog"><BiscuitCanvas outfit={outfitOf({ ...look, background: 'plain' })} scale={5} floor={false} anim={phase === 'write' ? 'Tail wag' : 'Idle'} auto={false} /></div>
          </div>
        </div>
      </div>
      <svg className="env-front" width="340" height="220" viewBox="0 0 340 220" aria-hidden="true">
        <path d="M0 1L150 114Q170 128 190 114L340 1V210Q340 220 330 220H10Q0 220 0 210Z" fill="#F8EDD6" />
        <path d="M4 217L152 104Q170 92 188 104L336 217Q333 220 328 220H12Q6 220 4 217Z" fill="#FFF7E6" stroke="#E6D8BC" strokeWidth="1.5" />
      </svg>
      {wax && <div className={'wax ' + wax}>
        {phase === 'pour' && <i className="wax-drop" />}
        {wax === 'broken' ? <><Wax half="l" /><Wax half="r" /></> : <Wax />}
        {(wax === 'set' || phase === 'press') && <div className="wax-paw"><PawPrint size={4} /></div>}
        {phase === 'lift' && <>{Array.from({ length: 12 }, (_, i) => <i key={i} className="glint" style={{ '--a': i * 30 + 'deg', '--d': (i % 3) * 14 + 'px' } as React.CSSProperties} />)}<i className="steam s1" /><i className="steam s2" /></>}
        {wax === 'set' && <i className="sheen" />}
      </div>}
      {(phase === 'pour' || phase === 'press' || phase === 'lift') && <svg className="stamp" width="80" height="180" viewBox="-40 -176 80 180" aria-hidden="true">
        <path d="M-19-150C-32-180 32-180 19-150C13-128 12-116 16-96H-16C-12-116-13-128-19-150Z" fill="#8A5830" /><path d="M-10-156C-14-164 0-168 2-164C-4-140-5-120-5-98H-12C-9-120-8-136-10-156Z" fill="#B67D4A" />
        <rect x="-21" y="-98" width="42" height="14" rx="3" fill="#E0AE2E" /><path d="M-21-84H21L32-60H-32Z" fill="#F6C94F" /><rect x="-34" y="-61" width="68" height="16" rx="5" fill="#C98F1E" /></svg>}
    </div>
    {children}
  </div>;
}
