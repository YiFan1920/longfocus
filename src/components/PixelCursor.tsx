import { useEffect, useRef } from 'react';
import arrow from '../assets/cursor/arrow@2x.png';
import hand from '../assets/cursor/hand@2x.png';

const SPRITES = {
  arrow: { src: arrow, w: 24, h: 38, hx: 0, hy: 0 },
  hand: { src: hand, w: 32, h: 34, hx: 10, hy: 0 },
};
const FOLLOW = 0.42;              // how far the cursor catches up each frame (lower = more lag)
const TRAIL = [0.34, 0.22, 0.12, 0.05]; // opacity of each ghost behind it, like the classic "pointer trails" setting
const CLICKABLE = 'button, a, canvas, [role="button"], input, label';

/**
 * Pixel cursor for the home page: the arrow (or hand over things you can click) eases after the mouse
 * and leaves a short trail of fading ghosts. Only on devices with a mouse, and not when reduced motion is on;
 * otherwise the plain pixel cursor from styles.css is used.
 */
export function PixelCursor({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const fine = matchMedia('(pointer: fine)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || calm) return;
    const el = root.current!, imgs = Array.from(el.querySelectorAll('img'));
    document.documentElement.classList.add('pixel-cursor-on');
    const target = { x: -100, y: -100 }, pts = imgs.map(() => ({ x: -100, y: -100 }));
    let kind: keyof typeof SPRITES = 'arrow', shown = false, started = false, raf = 0;
    const setKind = (k: keyof typeof SPRITES) => { if (k === kind) return; kind = k; imgs.forEach(i => { i.src = SPRITES[k].src; i.width = SPRITES[k].w; i.height = SPRITES[k].h; }); };
    const move = (e: PointerEvent) => {
      target.x = e.clientX; target.y = e.clientY;
      if (!started) { pts.forEach(p => { p.x = target.x; p.y = target.y; }); started = true; }
      const t = e.target as Element | null;
      const onHome = !!t?.closest?.('.home');
      if (onHome !== shown) { shown = onHome; el.style.opacity = onHome ? '1' : '0'; }
      setKind(t?.closest?.(CLICKABLE) ? 'hand' : 'arrow');
    };
    const leave = () => { shown = false; el.style.opacity = '0'; };
    const frame = () => {
      // Lead cursor eases toward the mouse; each ghost eases toward the one in front of it.
      pts[0].x += (target.x - pts[0].x) * FOLLOW; pts[0].y += (target.y - pts[0].y) * FOLLOW;
      for (let i = 1; i < pts.length; i++) { pts[i].x += (pts[i - 1].x - pts[i].x) * 0.5; pts[i].y += (pts[i - 1].y - pts[i].y) * 0.5; }
      const s = SPRITES[kind];
      imgs.forEach((img, i) => { img.style.transform = `translate3d(${Math.round(pts[i].x - s.hx)}px, ${Math.round(pts[i].y - s.hy)}px, 0)`; });
      raf = requestAnimationFrame(frame);
    };
    addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    document.documentElement.addEventListener('mouseleave', leave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave); document.documentElement.removeEventListener('mouseleave', leave);
      document.documentElement.classList.remove('pixel-cursor-on'); el.style.opacity = '0';
    };
  }, [active]);
  return <div ref={root} className="pixel-cursor" aria-hidden="true" style={{ opacity: 0 }}>
    {[1, ...TRAIL].map((o, i) => <img key={i} src={arrow} width={24} height={38} alt="" style={{ opacity: o, zIndex: 10 - i }} />)}
  </div>;
}
