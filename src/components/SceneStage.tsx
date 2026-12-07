import { useEffect, useRef, useState } from 'react';
import { Biscuit } from '../engine/biscuit.js';
import type { Outfit } from './pixel';
import { ROOMS } from '../scenes/images';

// Scenes are large, so each loads only when it's first shown.
const LOADERS: Record<string, () => Promise<any>> = {
  library: () => import('../scenes/library.js'),
  tatami: () => import('../scenes/tatami.js'),
  busstop: () => import('../scenes/busstop.js'),
};

// Biscuit sits on the shared seat line: drawn at 10 screen pixels per dog pixel, origin (500, 340), on a 1440 x 900 stage.
const X0 = 500, Y0 = 340, S = 10;

/** A full background scene with Biscuit sitting in it. Fills its parent, cropping to keep the 16:10 picture filled. */
/**
 * scene 'plain' draws no room: just Biscuit and a floor line on the page colour, in the same spot and size as in the scenes.
 * hint shows a speech bubble from Biscuit's head (e.g. "click to pet me").
 */
/** On tall, narrow screens (phones) the room is cropped; slide the view so Biscuit and his book stay in frame. */
const panX = (w: number, h: number) => (w / h < 0.8 ? 0.535 : 0.5);

export function SceneStage({ scene, outfit, anim, onPet, paused = false, still = false, hint, glow = false, clock }:
  { scene: string; outfit: Outfit; anim: string; onPet?: () => void; paused?: boolean; still?: boolean; hint?: string; glow?: boolean; clock?: { current: { t: number; moving: boolean } } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // How the 1440 x 900 stage maps onto the screen. Scenes fill the screen (cover). Plain colours have nothing to fill,
  // so on narrow screens the stage shrinks until Biscuit and his book fit across the width.
  const plain = scene === 'plain';
  const [box, setBox] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const c = ref.current?.parentElement; if (!c) return;
    const ro = new ResizeObserver(() => { const r = c.getBoundingClientRect(); setBox({ w: r.width, h: r.height }); });
    ro.observe(c); return () => ro.disconnect();
  }, []);
  const fit = (() => {
    const { w, h } = box, cover = Math.max(w / 1440, h / 900);
    if (plain) {
      const k = Math.min(cover, (w * 0.92) / 480);
      if (k >= cover) return { k, ox: (w - 1440 * k) / 2, oy: (h - 900 * k) / 2, w, px: 0.5 }; // same spot as the scenes
      return { k, ox: w / 2 - (X0 + 230) * k, oy: (h - 900 * k) / 2, w, px: 0.5 };
    }
    const px = panX(w, h);
    return { k: cover, ox: (w - 1440 * cover) * px, oy: (h - 900 * cover) / 2, w, px };
  })();
  const glowRef = useRef(glow); glowRef.current = glow;
  const dog = useRef<any>(null);
  const outfitRef = useRef(outfit); outfitRef.current = outfit;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const stillRef = useRef(still); stillRef.current = still;
  const [loaded, setLoaded] = useState<string | null>(null);
  if (!dog.current) dog.current = new Biscuit(anim);
  useEffect(() => { dog.current.play(anim); dog.current.setAuto(anim === 'Idle'); }, [anim]);

  useEffect(() => {
    let alive = true, raf = 0;
    if (scene === 'plain') {
      const c = ref.current!, ctx = c.getContext('2d')!;
      let last = performance.now();
      setLoaded(scene);
      const frame = (now: number) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        ctx.clearRect(0, 0, 1440, 900);
        if (glowRef.current) { // soft light behind Biscuit so he reads on dark colours
          const g = ctx.createRadialGradient(X0 + 200, Y0 + 110, 20, X0 + 200, Y0 + 110, 330);
          g.addColorStop(0, '#ffffff22'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1440, 900);
        }
        ctx.fillStyle = '#EFE7DC'; ctx.fillRect(X0 + 4 * S, Y0 + 21 * S, 38 * S, S);
        dog.current.tick(dt);
        dog.current.draw(ctx, outfitRef.current, X0, Y0, S);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      return () => { alive = false; cancelAnimationFrame(raf); };
    }
    LOADERS[scene]().then(mod => {
      if (!alive) return;
      const sc = mod.create({ roomUrl: ROOMS[scene] });
      const c = ref.current!, ctx = c.getContext('2d')!;
      const low = document.createElement('canvas'); low.width = sc.W; low.height = sc.H;
      const lctx = low.getContext('2d')!, img = lctx.createImageData(sc.W, sc.H), FR = img.data;
      const fg = document.createElement('canvas'); fg.width = sc.W; fg.height = sc.H; fg.getContext('2d')!.putImageData(new ImageData(sc.FG, sc.W, sc.H), 0, 0);
      const dogC = document.createElement('canvas'); dogC.width = 1440; dogC.height = 900; const dctx = dogC.getContext('2d')!;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let last = performance.now(), T = 0;
      setLoaded(scene);
      const frame = (now: number) => {
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        // "Still scene" (or the device's reduced-motion setting) freezes the room; Biscuit keeps moving.
        const move = !calm && !stillRef.current; if (move) T += dt;
        if (clock) clock.current = { t: T, moving: move };   // the study room's sounds follow the scene's clock
        sc.renderLow(FR, T, move ? dt : 0, !move); lctx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(low, 0, 0, 1440, 900);
        sc.drawBroad(ctx, T);
        dog.current.tick(dt);
        dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, 1440, 900);
        dog.current.draw(dctx, outfitRef.current, X0, Y0, S);
        dctx.globalCompositeOperation = 'source-atop'; sc.tint(dctx, X0, Y0);
        ctx.drawImage(dogC, 0, 0);
        ctx.drawImage(fg, 0, 0, 1440, 900);
        sc.drawSparkle(ctx, T);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [scene]);

  // Clicking Biscuit pets him. Map the click from the cropped canvas back to stage pixels.
  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.parentElement!.getBoundingClientRect();
    const x = (e.clientX - r.left - fit.ox) / fit.k, y = (e.clientY - r.top - fit.oy) / fit.k;
    if (x > X0 && x < X0 + 420 && y > Y0 && y < Y0 + 220) { dog.current.play('Pet'); setTimeout(() => dog.current.play(anim), 2400); onPet?.(); }
  };
  return <>
    <canvas ref={ref} width={1440} height={900} className="stage-canvas"
      style={plain ? { objectFit: 'fill', inset: 'auto', left: fit.ox, top: fit.oy, width: 1440 * fit.k, height: 900 * fit.k } : { objectPosition: `${fit.px * 100}% 50%` }} onClick={click} role="img" aria-label="Biscuit studying in the background scene" />
    {loaded !== scene && <div className="stage-loading">Setting up the room…</div>}
    {hint && <button className="bubble pet-tip" style={{ left: Math.min(fit.ox + (X0 + 356) * fit.k, fit.w - 170), top: fit.oy + (Y0 + 10) * fit.k, transform: `translateY(-100%)` }}
      onClick={() => { dog.current.play('Pet'); setTimeout(() => dog.current.play(anim), 2400); onPet?.(); }}>{hint}</button>}
  </>;
}
