import { useCallback, useState } from 'react';
import { SERIES, type SeriesId } from './engine/items';
import { getState, setState, useStore } from './state';
import { BiscuitCanvas, GiftIcon, outfitOf } from './components/pixel';
import { Customize, OddsModal, Onboarding, PreStudy } from './screens/Modals';
import { StudyRoom, startSession } from './screens/StudyRoom';
import { BoxOpening, Reveal, SessionComplete, completeSession } from './screens/Rewards';

type Screen = 'home' | 'study' | 'complete' | 'opening' | 'reveal';
type Sheet = null | 'onboarding' | 'customize' | 'prestudy' | { odds: SeriesId; back: Sheet };

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => getState().session ? 'study' : 'home');
  const [sheet, setSheet] = useState<Sheet>(() => getState().onboarded ? null : 'onboarding');
  const eq = useStore(s => s.equipped), pending = useStore(s => s.pending);
  const finish = useCallback(() => { completeSession(); setScreen('complete'); }, []);
  const openOdds = (s: SeriesId) => setSheet(prev => ({ odds: s, back: prev && typeof prev === 'object' ? prev.back : prev }));

  let body: React.ReactNode;
  if (screen === 'study' && getState().session) body = <StudyRoom onFinish={finish} onQuit={() => setScreen('home')} onSeries={openOdds} />;
  else if (screen === 'complete' && pending) body = <SessionComplete onOpen={() => pending.itemId ? setScreen('opening') : (useStoreReset(), setScreen('home'))} />;
  else if (screen === 'opening' && pending) body = <BoxOpening onRevealed={() => setScreen('reveal')} />;
  else if (screen === 'reveal' && pending) body = <Reveal onDone={() => setScreen('home')} />;
  else body = <main className="home">
    <div className="corner"><button className="chip" onClick={() => setSheet('customize')}>Wardrobe</button><button className="chip" onClick={() => setSheet('onboarding')}>How it works</button></div>
    <h1>LongFocus</h1>
    <p className="tag">Focus to earn blindboxes. Dress up your little dachshund!</p>
    <div className="dog-wrap">
      <BiscuitCanvas outfit={outfitOf(eq)} scale={12} />
      <button className="bubble" onClick={() => setSheet('customize')}>dress me up</button>
    </div>
    <div className="actions">
      <button className="btn btn-dark" onClick={() => setSheet('prestudy')}>Start Studying →</button>
      <button className="btn btn-light" onClick={() => setSheet('onboarding')}>See how it works</button>
    </div>
    {pending?.itemId && <div className="pending"><GiftIcon series={pending.series} size={34} /><span>You have an unopened <b>{SERIES[pending.series].box}</b></span><button className="btn btn-dark" style={{ minHeight: 36, padding: '6px 16px' }} onClick={() => setScreen('opening')}>Open</button></div>}
  </main>;

  return <>
    {body}
    {sheet === 'onboarding' && <Onboarding onDone={() => setSheet(null)} />}
    {sheet === 'customize' && <Customize onClose={() => setSheet(null)} onSeries={openOdds} />}
    {sheet === 'prestudy' && <PreStudy onClose={() => setSheet(null)} onSeries={openOdds} onStart={(subj, min, series) => { startSession(subj, min, series); setSheet(null); setScreen('study'); }} />}
    {sheet && typeof sheet === 'object' && <OddsModal initial={sheet.odds} onClose={() => setSheet(sheet.back)} />}
  </>;
}
// A finished series gives no box: clear the empty reward and go home.
function useStoreReset() { setState(s => { s.pending = null; }); }
