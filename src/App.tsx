import { useCallback, useState } from 'react';
import { SERIES, type SeriesId } from './engine/items';
import { getState, setState, useStore } from './state';
import { BiscuitCanvas, GiftIcon, outfitOf } from './components/pixel';
import { Customize, OddsModal, Onboarding, PreStudy } from './screens/Modals';
import { StudyRoom, startSession } from './screens/StudyRoom';
import { PixelCursor } from './components/PixelCursor';
import { BoxOpening, Reveal, SessionComplete, completeSession } from './screens/Rewards';

type Screen = 'home' | 'study' | 'complete' | 'opening' | 'reveal';
type Sheet = null | 'onboarding' | 'customize' | 'prestudy' | { odds: SeriesId; back: Sheet };

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => getState().session ? 'study' : 'home');
  // Everyone lands on the home page. First-timers see the onboarding when they first press Start Studying, then carry on to set-up.
  const [sheet, setSheet] = useState<Sheet>(null);
  const [afterOnboarding, setAfterOnboarding] = useState<Sheet>(null);
  const startStudying = () => { if (getState().onboarded) setSheet('prestudy'); else { setAfterOnboarding('prestudy'); setSheet('onboarding'); } };
  const eq = useStore(s => s.equipped), pending = useStore(s => s.pending);
  const finish = useCallback(() => { completeSession(); setScreen('complete'); }, []);
  const openOdds = (s: SeriesId) => setSheet(prev => ({ odds: s, back: prev && typeof prev === 'object' ? prev.back : prev }));

  // The odds pop-up opens on top of whatever sheet it came from, which stays open underneath.
  const base = sheet && typeof sheet === 'object' ? sheet.back : sheet;
  let body: React.ReactNode, isHome = false;
  if (screen === 'study' && getState().session) body = <StudyRoom onFinish={finish} onQuit={() => setScreen('home')} />;
  else if (screen === 'complete' && pending) body = <SessionComplete onOpen={() => pending.itemId ? setScreen('opening') : (useStoreReset(), setScreen('home'))} />;
  else if (screen === 'opening' && pending) body = <BoxOpening onRevealed={() => setScreen('reveal')} />;
  else if (screen === 'reveal' && pending) body = <Reveal onDone={() => setScreen('home')} />;
  else isHome = true, body = <main className="home">
    <h1>LongFocus</h1>
    <p className="tag">Focus to earn blindboxes. Dress up your little dachshund!</p>
    <div className="dog-wrap">
      <BiscuitCanvas outfit={outfitOf(eq)} scale={12} />
      <button className="bubble" onClick={() => setSheet('customize')} aria-label="Dress up Biscuit">dress me up</button>
    </div>
    <div className="actions">
      <button className="btn btn-dark" onClick={startStudying}>Start Studying →</button>
      <button className="btn btn-light" onClick={() => setSheet('onboarding')}>See how it works</button>
    </div>
    {pending?.itemId && <div className="pending"><GiftIcon series={pending.series} size={34} /><span>You have an unopened <b>{SERIES[pending.series].box}</b></span><button className="btn btn-dark" style={{ minHeight: 36, padding: '6px 16px' }} onClick={() => setScreen('opening')}>Open</button></div>}
  </main>;

  return <>
    <PixelCursor active={isHome} />
    {body}
    {base === 'onboarding' && <Onboarding onDone={() => { setSheet(afterOnboarding); setAfterOnboarding(null); }} />}
    {base === 'customize' && <Customize onClose={() => setSheet(null)} />}
    {base === 'prestudy' && <PreStudy onClose={() => setSheet(null)} onSeries={openOdds} onStart={(subj, min, series) => { startSession(subj, min, series); setSheet(null); setScreen('study'); }} />}
    {sheet && typeof sheet === 'object' && <OddsModal initial={sheet.odds} stacked={!!sheet.back} onClose={() => setSheet(sheet.back)} />}
  </>;
}
// A finished series gives no box: clear the empty reward and go home.
function useStoreReset() { setState(s => { s.pending = null; }); }
