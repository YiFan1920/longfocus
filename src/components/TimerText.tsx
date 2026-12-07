import { useEffect, useLayoutEffect, useState } from 'react';
import type { TimerFont } from '../state';

// tracking (em) matches the letter-spacing the plain timer uses for each font in styles.css
export const TIMER_FONTS: Record<TimerFont, { name: string; family: string; weight: number; tracking: number }> = {
  pixel: { name: 'Pixel', family: "'Jersey 10'", weight: 400, tracking: 0 },
  serif: { name: 'Serif', family: "'Instrument Serif'", weight: 400, tracking: -0.01 },
  fredoka: { name: 'Fredoka', family: 'Fredoka', weight: 600, tracking: -0.01 },
  clean: { name: 'Clean', family: 'Inter', weight: 200, tracking: -0.04 },
};
/** Canvas text normally picks up the page's CSS letter-spacing in some browsers; set it explicitly so both glass layers match. */
function track(x: CanvasRenderingContext2D, px: number) { (x as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${px}px`; }
const IDS = Object.keys(TIMER_FONTS) as TimerFont[];

/** Digit measurements for a font at 100px: digit height, and how far (in em) to shift the text so the digits sit centred in their line. */
function measure(f: { family: string; weight: number }) {
  const x = document.createElement('canvas').getContext('2d')!;
  x.font = `${f.weight} 100px ${f.family}, monospace`;
  const m = x.measureText('0123456789');
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 70;
  const dy = (m.fontBoundingBoxDescent - m.fontBoundingBoxAscent + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200;
  return { h, dy: Number.isFinite(dy) ? dy : 0 };
}

export interface DigitFit { k: number; dy: number }
const ONE: DigitFit = { k: 1, dy: 0 };
let cached: Record<TimerFont, DigitFit> | null = null;
/**
 * For each timer font: k, a font-size multiplier giving the same digit height as the pixel font,
 * and dy, a vertical shift (em) that centres the digits. Switching fonts then changes the look but not the size or position.
 */
export function useDigitScale() {
  const [k, setK] = useState<Record<TimerFont, DigitFit>>(cached ?? { pixel: ONE, serif: ONE, fredoka: ONE, clean: ONE });
  useEffect(() => {
    if (cached) return;
    let alive = true;
    Promise.all(IDS.map(id => document.fonts.load(`${TIMER_FONTS[id].weight} 100px ${TIMER_FONTS[id].family}`, '0123456789').catch(() => null)))
      .then(() => {
        const ref = measure(TIMER_FONTS.pixel).h;
        const next = Object.fromEntries(IDS.map(id => { const m = measure(TIMER_FONTS[id]); return [id, { k: +(ref / m.h).toFixed(3), dy: +m.dy.toFixed(3) }]; })) as Record<TimerFont, DigitFit>;
        cached = next; if (alive) setK(next);
      });
    return () => { alive = false; };
  }, []);
  return k;
}

/**
 * Timer digits made of glass, like the iPhone lock-screen clock: the room behind shows through each digit,
 * blurred and brightened, with a bright rim along the top edges and a soft shadow underneath.
 * The digit shapes are drawn to a canvas and used as a mask for a backdrop blur.
 */
export function GlassTimer({ text, font, size, light }: { text: string; font: TimerFont; size: number; light: boolean }) {
  const f = TIMER_FONTS[font];
  const [mask, setMask] = useState('');
  const [shine, setShine] = useState('');
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const fontStr = `${f.weight} ${size}px ${f.family}, monospace`;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const ls = f.tracking * size;
    const mc = document.createElement('canvas'), m = mc.getContext('2d')!;
    m.font = fontStr; track(m, ls);
    const met = m.measureText(text), pad = Math.ceil(size * 0.12);
    const asc = met.actualBoundingBoxAscent, desc = met.actualBoundingBoxDescent;
    const w = Math.ceil(met.width + pad * 2), h = Math.ceil(asc + desc + pad * 2), bx = pad, by = pad + asc;
    mc.width = w * dpr; mc.height = h * dpr; m.scale(dpr, dpr); m.font = fontStr; track(m, ls); m.fillStyle = '#fff'; m.fillText(text, bx, by);
    setMask(mc.toDataURL()); setBox({ w, h });

    // Both layers are drawn on detached canvases, so page CSS (letter-spacing, number styles) can't shift one against the other.
    const c = document.createElement('canvas');
    c.width = w * dpr; c.height = h * dpr;
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.font = fontStr; track(g, ls); g.lineJoin = 'round';
    // Soft shadow and (on light backgrounds) a faint outline, kept outside the digits only.
    g.save(); g.shadowColor = light ? 'rgba(40,30,20,.22)' : 'rgba(20,10,40,.22)'; g.shadowBlur = size * 0.07; g.shadowOffsetY = size * 0.025;
    g.fillStyle = '#000'; g.fillText(text, bx, by); g.restore();
    if (light) { g.lineWidth = Math.max(1.5, size * 0.012); g.strokeStyle = 'rgba(40,30,20,.2)'; g.strokeText(text, bx, by); }
    g.globalCompositeOperation = 'destination-out'; g.fillText(text, bx, by); g.globalCompositeOperation = 'source-over';
    // Sheen inside the glass.
    const top = by - asc, bottom = by + desc;
    const sheen = g.createLinearGradient(0, top, 0, bottom);
    sheen.addColorStop(0, light ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.38)'); sheen.addColorStop(0.55, 'rgba(255,255,255,.10)'); sheen.addColorStop(1, 'rgba(255,255,255,.2)');
    g.fillStyle = sheen; g.fillText(text, bx, by);
    // Bright rim, strongest at the top like light catching the edge.
    const rim = g.createLinearGradient(0, top, 0, bottom);
    rim.addColorStop(0, 'rgba(255,255,255,.5)'); rim.addColorStop(1, 'rgba(255,255,255,.14)');
    g.lineWidth = Math.max(1, size * 0.009); g.strokeStyle = rim; g.strokeText(text, bx, by);
    setShine(c.toDataURL());
  }, [text, font, size, light, f.family, f.weight, f.tracking]);
  return <span className={'glass-timer' + (light ? ' on-light' : '')} style={{ width: box.w, height: box.h }}>
    <span className="glass-body" style={{ WebkitMaskImage: mask ? `url(${mask})` : undefined, maskImage: mask ? `url(${mask})` : undefined }} />
    {shine && <img src={shine} alt="" draggable={false} style={{ width: box.w, height: box.h }} />}
  </span>;
}
