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
export function SceneStage({ scene, outfit, anim, onPet, paused = false, still = false }: { scene: string; outfit: Outfit; anim: string; onPet?: () => void; paused?: boolean; still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dog = useRef<any>(null);
  const outfitRef = useRef(outfit); outfitRef.current = outfit;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const stillRef = useRef(still); stillRef.current = still;
  const [loaded, setLoaded] = useState<string | null>(null);
  if (!dog.current) dog.current = new Biscuit(anim);
  useEffect(() => { dog.current.play(anim); dog.current.setAuto(anim === 'Idle'); }, [anim]);

  useEffect(() => {
    let alive = true, raf = 0;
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
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        // "Still scene" (or the device's reduced-motion setting) freezes the room; Biscuit keeps moving.
        const move = !calm && !stillRef.current; if (move) T += dt;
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
    const r = e.currentTarget.getBoundingClientRect(), k = Math.max(r.width / 1440, r.height / 900);
    const x = (e.clientX - r.left - (r.width - 1440 * k) / 2) / k, y = (e.clientY - r.top - (r.height - 900 * k) / 2) / k;
    if (x > X0 && x < X0 + 420 && y > Y0 && y < Y0 + 220) { dog.current.play('Pet'); setTimeout(() => dog.current.play(anim), 2400); onPet?.(); }
  };
  return <>
    <canvas ref={ref} width={1440} height={900} className="stage-canvas" onClick={click} role="img" aria-label="Biscuit studying in the background scene" />
    {loaded !== scene && <div className="stage-loading">Setting up the room…</div>}
  </>;
}
