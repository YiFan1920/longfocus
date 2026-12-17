import { useCallback, useEffect, useRef, useState } from 'react';
import { SERIES, type SeriesId } from './engine/items';
import { TESTING, getState, resetAll, setState, useStore } from './state';
import { BiscuitCanvas, GiftIcon, outfitOf } from './components/pixel';
import { Customize, OddsModal, Onboarding, PreStudy } from './screens/Modals';
import { cueNow, unlockAudio } from './audio';
import { StudyRoom, startSession } from './screens/StudyRoom';
import { PixelCursor } from './components/PixelCursor';
import { BoxOpening, Reveal, SessionComplete, completeSession } from './screens/Rewards';
import { AccountCorner, GiftChip, SaveNudge, SignInSheet, WelcomeGift, shouldAutoPrompt } from './components/Account';
import { cloudEnabled, useAuth } from './cloud';
import { StudyLog, StudyLogButton } from './screens/StudyLog';

type Screen = 'home' | 'study' | 'complete' | 'opening' | 'reveal' | 'log';
type Sheet = null | 'onboarding' | 'customize' | 'prestudy' | { odds: SeriesId; back: Sheet };

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => getState().session ? 'study' : 'home');
  // Everyone lands on the home page. First-timers see the onboarding when they first press Start Studying, then carry on to set-up.
  const [sheet, setSheet] = useState<Sheet>(null);
  const [afterOnboarding, setAfterOnboarding] = useState<Sheet>(null);
  const startStudying = () => { if (getState().onboarded) setSheet('prestudy'); else { setAfterOnboarding('prestudy'); setSheet('onboarding'); } };
  const eq = useStore(s => s.equipped), pending = useStore(s => s.pending);
  const finish = useCallback(() => { cueNow(); completeSession(); setScreen('complete'); }, []);
  // Accounts: the sign-in pop-up (also shown by itself once per visit to signed-out people), and the welcome gift.
  const { ready, user } = useAuth();
  const [signin, setSignin] = useState<null | 'auto' | 'button' | 'reward'>(null);
  const [gift, setGift] = useState(false);
  const gifts = useStore(s => s.giftBoxes ?? 0), prevGifts = useRef(gifts);
  useEffect(() => { if (gifts > prevGifts.current) { setSignin(null); setGift(true); } prevGifts.current = gifts; }, [gifts]);
  useEffect(() => {
    if (!cloudEnabled || !ready || user || screen !== 'home' || sheet || signin) return;
    const t = setTimeout(() => { if (shouldAutoPrompt()) setSignin('auto'); }, 700);
    return () => clearTimeout(t);
  }, [ready, user, screen, sheet, signin]);
  const openOdds = (s: SeriesId) => setSheet(prev => ({ odds: s, back: prev && typeof prev === 'object' ? prev.back : prev }));

  // The odds pop-up opens on top of whatever sheet it came from, which stays open underneath.
  const base = sheet && typeof sheet === 'object' ? sheet.back : sheet;
  let body: React.ReactNode, isHome = false;
  if (screen === 'study' && getState().session) body = <StudyRoom onFinish={finish} onQuit={() => setScreen('home')} />;
  else if (screen === 'complete' && pending) body = <SessionComplete onOpen={() => pending.itemId ? setScreen('opening') : (clearPending(), setScreen('home'))} />;
  else if (screen === 'opening' && pending) body = <BoxOpening onRevealed={() => setScreen('reveal')} />;
  else if (screen === 'reveal' && pending) body = <Reveal onDone={() => setScreen('home')} footer={<SaveNudge onSignIn={() => setSignin('reward')} />} />;
  else if (screen === 'log') body = <StudyLog onClose={() => setScreen('home')} />;
  else isHome = true, body = <main className="home">
    <StudyLogButton onOpen={() => setScreen('log')} />
    <AccountCorner onSignIn={() => setSignin('button')} />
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
    <GiftChip onOpen={() => setGift(true)} />
    <a className="home-privacy" href="./privacy.html">Privacy</a>
    {TESTING && <div className="test-tools"><ResetButton /></div>}
    {pending?.itemId && <div className="pending"><GiftIcon series={pending.series} size={34} /><span>You have an unopened <b>{SERIES[pending.series].box}</b></span><button className="btn btn-dark" style={{ minHeight: 36, padding: '6px 16px' }} onClick={() => setScreen('opening')}>Open</button></div>}
  </main>;

  return <>
    <PixelCursor active={isHome || screen === 'log'} />
    {body}
    {base === 'onboarding' && <Onboarding onDone={() => { setSheet(afterOnboarding); setAfterOnboarding(null); }} />}
    {base === 'customize' && <Customize onClose={() => setSheet(null)} />}
    {base === 'prestudy' && <PreStudy onClose={() => setSheet(null)} onSeries={openOdds} onStart={(subj, min, series) => { unlockAudio(); startSession(subj, min, series); setSheet(null); setScreen('study'); }} />}
    {signin && <SignInSheet reason={signin} onClose={() => setSignin(null)} />}
    {gift && gifts > 0 && <WelcomeGift onClose={() => setGift(false)} onOpen={() => setScreen('opening')} />}
    {sheet && typeof sheet === 'object' && <OddsModal initial={sheet.odds} stacked={!!sheet.back} onClose={() => setSheet(sheet.back)} />}
  </>;
}
// A finished series gives no box: clear the empty reward and go home.
function clearPending() { setState(s => { s.pending = null; }); }
// Testing only (local dev and preview links): wipe this browser's save back to a brand-new player. Asks for a second tap.
function ResetButton() {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return <button onClick={() => armed ? (resetAll(), setArmed(false)) : setArmed(true)}
    title="Testing only: remove every accessory, outfit, fur and background, as if you were a brand-new player">
    {armed ? 'Tap again to reset' : 'Test · Reset everything'}</button>;
}
