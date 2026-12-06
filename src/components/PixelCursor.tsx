import { useEffect, useRef } from 'react';
import arrow from '../assets/cursor/arrow@2x.png';
import hand from '../assets/cursor/hand@2x.png';

const SPRITES = {
  arrow: { src: arrow, w: 24, h: 38, hx: 0, hy: 0 },
  hand: { src: hand, w: 32, h: 34, hx: 10, hy: 0 },
};
const FOLLOW = 0.42;   // how far the cursor catches up each frame (lower = more lag)
const SPACING = 9;     // px of movement between trail pixels
const PX = 2;          // trail art is drawn on a 2px grid so it stays crisp and pixel-y
// The soft greys from the corner pixels in Figma, plus one a touch deeper so the trail still reads on white.
const COLOURS = ['#EBE9E5', '#E5E1DC', '#F1EFED', '#DCD7D0'];
const CLICKABLE = 'button, a, canvas, [role="button"], input, label';

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; col: string; spark: boolean }

/**
 * Pixel cursor for the home page: the arrow (or hand over things you can click) eases after the mouse and
 * leaves a trail of soft grey pixels and little pixel sparkles that drift and fade.
 * Only on devices with a mouse, and not when reduced motion is on; otherwise the plain pixel cursor from styles.css is used.
 */
export function PixelCursor({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const fine = matchMedia('(pointer: fine)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || calm) return;
    const el = root.current!, img = el.querySelector('img')!, cv = el.querySelector('canvas')!, ctx = cv.getContext('2d')!;
    document.documentElement.classList.add('pixel-cursor-on');
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const target = { x: -100, y: -100 }, pos = { x: -100, y: -100 }, last = { x: -100, y: -100 };
    const bits: Bit[] = [];
    let kind: keyof typeof SPRITES = 'arrow', shown = false, started = false, raf = 0, prev = performance.now(), n = 0;
    const setKind = (k: keyof typeof SPRITES) => { if (k === kind) return; kind = k; img.src = SPRITES[k].src; img.width = SPRITES[k].w; img.height = SPRITES[k].h; };
    const spawn = (x: number, y: number, dx: number, dy: number) => {
      const spark = n++ % 5 === 2;
      bits.push({
        x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6,
        vx: -dx * 0.02 + (Math.random() - 0.5) * 10, vy: -dy * 0.02 + 6 + Math.random() * 8,
        age: 0, life: 0.55 + Math.random() * 0.45, size: spark ? 3 : 2 + Math.floor(Math.random() * 3),
        col: spark ? COLOURS[3] : COLOURS[Math.floor(Math.random() * 3)], spark,
      });
      if (bits.length > 160) bits.shift();
    };
    const move = (e: PointerEvent) => {
      target.x = e.clientX; target.y = e.clientY;
      if (!started) { pos.x = last.x = target.x; pos.y = last.y = target.y; started = true; }
      const t = e.target as Element | null;
      const onHome = !!t?.closest?.('.home');
      if (onHome !== shown) { shown = onHome; el.style.opacity = onHome ? '1' : '0'; }
      setKind(t?.closest?.(CLICKABLE) ? 'hand' : 'arrow');
    };
    const leave = () => { shown = false; el.style.opacity = '0'; };
    const snap = (v: number) => Math.round(v / PX) * PX;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      pos.x += (target.x - pos.x) * FOLLOW; pos.y += (target.y - pos.y) * FOLLOW;
      // Drop trail pixels along the path the cursor tip has travelled.
      const dx = pos.x - last.x, dy = pos.y - last.y, dist = Math.hypot(dx, dy);
      if (shown && dist >= SPACING) {
        const steps = Math.floor(dist / SPACING);
        for (let i = 1; i <= steps; i++) spawn(last.x + dx * i / steps, last.y + dy * i / steps, dx, dy);
        last.x = pos.x; last.y = pos.y;
      } else if (!shown) { last.x = pos.x; last.y = pos.y; }
      const s = SPRITES[kind];
      img.style.transform = `translate3d(${Math.round(pos.x - s.hx)}px, ${Math.round(pos.y - s.hy)}px, 0)`;

      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.age += dt;
        if (b.age >= b.life) { bits.splice(i, 1); continue; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        const k = b.age / b.life;
        ctx.globalAlpha = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
        ctx.fillStyle = b.col;
        const u = Math.max(1, Math.round(b.size * (1 - k * 0.5))) * PX, x = snap(b.x), y = snap(b.y);
        if (b.spark) { // little pixel plus-sign sparkle
          ctx.fillRect(x - u * 1.5, y - u / 2, u * 3, u); ctx.fillRect(x - u / 2, y - u * 1.5, u, u * 3);
        } else ctx.fillRect(x - u / 2, y - u / 2, u, u);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('mouseleave', leave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('resize', size);
      document.documentElement.removeEventListener('mouseleave', leave);
      document.documentElement.classList.remove('pixel-cursor-on'); el.style.opacity = '0';
    };
  }, [active]);
  return <div ref={root} className="pixel-cursor" aria-hidden="true" style={{ opacity: 0 }}>
    <canvas />
    <img src={arrow} width={24} height={38} alt="" />
  </div>;
}
