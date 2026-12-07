// Music and scene sounds for the study room (Web Audio).
// Each scene has: a song (loops), a sound bed (a 90 s loop with 2 s of wrap-around tail, overlap-looped so it never clicks),
// and timed sounds that play exactly when the scene shows them (the trains, the vending machine visitor).
// Music and sounds have separate volumes, so either can be switched off.

const BASE = import.meta.env.BASE_URL + 'audio/';
const LOOP = 90, TAIL = 2, FADE = 1.2;

export interface SceneSound { song: string; title: string; events?: { file: string; period: number; at: number }[] }
/** Keyed by the background's scene id. Plain colour rooms have no entry, so they're quiet. */
export const SCENE_SOUND: Record<string, SceneSound> = {
  library: { song: 'library', title: 'Midnight Stacks' },
  busstop: { song: 'busstop', title: 'Last Bus Blossoms', events: [{ file: 'busstop_train', period: 24, at: 4.5 }, { file: 'busstop_visitor', period: 50, at: 0 }] },
  tatami: { song: 'twilight', title: 'Golden Hour Window', events: [{ file: 'twilight_train', period: 34, at: -0.4 }] },
};

let ctx: AudioContext | null = null;
let musicBus: GainNode, ambBus: GainNode, master: GainNode;
const cache = new Map<string, Promise<AudioBuffer>>();

/** Call from a tap/click (browsers only allow sound after one). Safe to call often. */
export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      ambBus = ctx.createGain(); ambBus.connect(master);
    }
    if (ctx.state === 'suspended' && want.playing) void ctx.resume();
  } catch { /* no sound on this device: the app works the same without it */ }
}

function load(name: string) {
  if (!cache.has(name)) {
    const p = fetch(BASE + name + '.mp3').then(r => { if (!r.ok) throw new Error(r.statusText); return r.arrayBuffer(); })
      .then(b => new Promise<AudioBuffer>((res, rej) => ctx!.decodeAudioData(b, res, rej)));
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return cache.get(name)!;
}

/** One scene's sound. */
class Layer {
  key: string; s: SceneSound; musicOut: GainNode; ambOut: GainNode;
  sources: AudioBufferSourceNode[] = []; timers: number[] = []; dead = false;
  nextBed = 0; bedBuf: AudioBuffer | null = null; lastEvent: Record<string, number> = {};
  constructor(key: string, s: SceneSound) {
    this.key = key; this.s = s;
    const c = ctx!;
    this.musicOut = c.createGain(); this.ambOut = c.createGain();      // per-scene gains, so scenes can crossfade
    this.musicOut.gain.value = 0; this.ambOut.gain.value = 0;
    this.musicOut.connect(musicBus); this.ambOut.connect(ambBus);
    void this.start();
  }
  fadeTo(v: number, secs = FADE) {
    const t = ctx!.currentTime;
    for (const g of [this.musicOut.gain, this.ambOut.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + secs); }
  }
  async start() {
    try {
      const [song, bed] = await Promise.all([load(this.s.song + '_song'), load(this.s.song + '_bed')]);
      if (this.dead) return;
      const c = ctx!;
      const src = c.createBufferSource(); src.buffer = song; src.loop = true; src.connect(this.musicOut); src.start(); this.sources.push(src);
      this.bedBuf = bed; this.nextBed = c.currentTime + 0.05; this.scheduleBed();
      this.fadeTo(1);
      this.s.events?.forEach(e => void load(e.file));
    } catch { /* missing file or no decoder: stay quiet */ }
  }
  /** Overlap-loop the bed: each copy carries 2 s of the loop's start at its end, so crossfading the overlap is seamless. */
  scheduleBed() {
    if (this.dead || !this.bedBuf) return;
    const c = ctx!;
    while (this.nextBed < c.currentTime + 4) {
      const at = this.nextBed, src = c.createBufferSource(), g = c.createGain();
      src.buffer = this.bedBuf; src.connect(g); g.connect(this.ambOut);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + TAIL);
      g.gain.setValueAtTime(1, at + LOOP); g.gain.linearRampToValueAtTime(0, at + LOOP + TAIL);
      src.start(at); src.stop(at + LOOP + TAIL + 0.05); this.sources.push(src);
      src.onended = () => { this.sources = this.sources.filter(s => s !== src); };
      this.nextBed = at + LOOP;
    }
    this.timers.push(window.setTimeout(() => this.scheduleBed(), 2000));
  }
  /** Play scene-timed sounds when the scene's clock reaches them. */
  tickEvents(sceneT: number, moving: boolean) {
    if (this.dead || !moving || !this.s.events) return;
    const c = ctx!;
    for (const e of this.s.events) {
      const k = Math.ceil((sceneT - e.at) / e.period), startT = k * e.period + e.at, lead = startT - sceneT;
      if (lead < 0 || lead > 0.6 || this.lastEvent[e.file] === k) continue;
      this.lastEvent[e.file] = k;
      void load(e.file).then(buf => {
        if (this.dead) return;
        const src = c.createBufferSource(); src.buffer = buf; src.connect(this.ambOut); src.start(c.currentTime + lead); this.sources.push(src);
        src.onended = () => { this.sources = this.sources.filter(s => s !== src); };
      }).catch(() => {});
    }
  }
  stop(secs = FADE) {
    this.dead = true; this.fadeTo(0, secs);
    this.timers.forEach(clearTimeout);
    const end = ctx!.currentTime + secs + 0.1;
    for (const s of this.sources) { try { s.stop(end); } catch { /* already stopped */ } }
    setTimeout(() => { this.musicOut.disconnect(); this.ambOut.disconnect(); }, (secs + 0.3) * 1000);
  }
}

let layer: Layer | null = null;
const want = { scene: null as string | null, playing: false, music: true, ambience: true };
let ticker = 0;

function apply() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const ramp = (g: AudioParam, v: number, s = 0.5) => { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); };
  ramp(musicBus.gain, want.music ? 1 : 0); ramp(ambBus.gain, want.ambience ? 1 : 0);
  const sound = want.scene ? SCENE_SOUND[want.scene] : undefined;
  const audible = want.playing && !!sound && (want.music || want.ambience);
  if (layer && (!sound || layer.key !== want.scene)) { layer.stop(); layer = null; }
  if (audible && !layer && sound) layer = new Layer(want.scene!, sound);
  ramp(master.gain, audible ? 1 : 0, audible ? 0.8 : 0.6);
  if (audible) { if (ctx.state === 'suspended') void ctx.resume(); }
  else setTimeout(() => {   // once faded, pause the whole thing so the song picks up where it left off
    const still = want.playing && !!want.scene && !!SCENE_SOUND[want.scene] && (want.music || want.ambience);
    if (ctx && !still && !cue && ctx.state === 'running') void ctx.suspend();
  }, 900);
}

/** The study room tells us what should be heard; we fade to match. */
export function setSound(next: Partial<typeof want>) {
  Object.assign(want, next);
  if (want.playing) unlockAudio();
  apply();
}

/** Start/stop following the scene's clock (for timed sounds). getT returns the scene's animation time and whether it's moving. */
export function followScene(getT: () => { t: number; moving: boolean }) {
  clearInterval(ticker);
  ticker = window.setInterval(() => { if (layer && want.playing) { const { t, moving } = getT(); layer.tickEvents(t, moving); } }, 200);
  return () => clearInterval(ticker);
}

// ---------- "session complete" level-up sound ----------
// Scheduled on the audio clock for the exact moment the timer ends, so it plays on time even if the tab is in the background
// (browsers slow down timers there, but not audio). If it couldn't be scheduled, finishing plays it straight away.
let cue: { src: AudioBufferSourceNode; at: number } | null = null;
let cueToken = 0;
export function armCue(secondsLeft: number) {
  disarmCue();
  if (!ctx || secondsLeft <= 0) return;
  const token = ++cueToken;
  void load('levelup').then(buf => {
    if (token !== cueToken || !ctx) return;
    const g = ctx.createGain(); g.gain.value = 0.9; g.connect(ctx.destination);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(g);
    const at = ctx.currentTime + Math.max(0.05, secondsLeft - 0.15);
    src.start(at); cue = { src, at };
    src.onended = () => { if (cue?.src === src) cue = null; };
  }).catch(() => {});
}
export function disarmCue() {
  cueToken++;
  if (cue) { try { cue.src.stop(); } catch { /* not started */ } cue = null; }
}
/** The session just finished: make sure the level-up sound is heard (unless the scheduled one is already playing). */
export function cueNow() {
  if (ctx && cue && Math.abs(cue.at - ctx.currentTime) < 2.5) { if (ctx.state === 'suspended') void ctx.resume(); return; }
  disarmCue();
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    void load('levelup').then(buf => { const src = ctx!.createBufferSource(), g = ctx!.createGain(); g.gain.value = 0.9; src.buffer = buf; src.connect(g); g.connect(ctx!.destination); src.start(); }).catch(() => {});
  } else {
    try { const a = new Audio(BASE + 'levelup.mp3'); a.volume = 0.9; void a.play().catch(() => {}); } catch { /* no sound available */ }
  }
}

/** Leaving the study room: fade everything out. */
export function stopSound() {
  want.playing = false; want.scene = null;
  if (layer) { layer.stop(0.8); layer = null; }
  apply();
}
