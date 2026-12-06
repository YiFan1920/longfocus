import { THUMBS } from '../scenes/images';
import { useEffect, useRef } from 'react';
import { Biscuit, drawStill } from '../engine/biscuit.js';
import { byId, SERIES, type Item, type SeriesId } from '../engine/items';
import type { State } from '../state';

export interface Outfit { fur: NonNullable<Item['fur']>; clothing: Item | null; accessory: Item | null }
export function outfitOf(eq: State['equipped']): Outfit {
  return { fur: byId(eq.fur)?.fur ?? byId('black-tan')!.fur!, clothing: byId(eq.clothing) ?? null, accessory: byId(eq.accessory) ?? null };
}

/** A live, animated Biscuit. Click him to pet. */
export function BiscuitCanvas({ outfit, anim = 'Idle', auto = true, scale = 10, floor = true, className, onPet }:
  { outfit: Outfit; anim?: string; auto?: boolean; scale?: number; floor?: boolean; className?: string; onPet?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dog = useRef<any>(null);
  const outfitRef = useRef(outfit); outfitRef.current = outfit;
  if (!dog.current) dog.current = new Biscuit(anim);
  useEffect(() => { dog.current.play(anim); dog.current.setAuto(auto && anim === 'Idle'); }, [anim, auto]);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      dog.current.tick(dt);
      ctx.clearRect(0, 0, c.width, c.height);
      if (floor) { ctx.fillStyle = '#EFE7DC'; ctx.fillRect(6 * scale, 27 * scale, 31 * scale, scale); }
      dog.current.draw(ctx, outfitRef.current, 2 * scale, 6 * scale, scale);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scale, floor]);
  return <canvas ref={ref} width={46 * scale} height={30 * scale} className={'pixelated ' + (className ?? '')}
    onClick={() => { dog.current.play('Pet'); onPet?.(); }} aria-label="Biscuit the dachshund. Click to pet him." role="img" />;
}

/** Biscuit standing still, for thumbnails. */
export function BiscuitStill({ outfit, scale = 4 }: { outfit: Outfit; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, ctx = c.getContext('2d')!; ctx.clearRect(0, 0, c.width, c.height); drawStill(ctx, outfit, 0, 4 * scale, scale); }, [outfit, scale]);
  return <canvas ref={ref} width={42 * scale} height={26 * scale} className="pixelated" />;
}

const MASK: [number, number][] = [];
for (let y = 10; y <= 13; y++) for (let x = 11; x <= 25; x++) MASK.push([x, y]);
for (let y = 14; y <= 17; y++) for (let x = 11; x <= 33; x++) if (!(x === 33 && y === 17)) MASK.push([x, y]);

/** An item's own pixel art, fitted into a box. */
export function ItemArt({ item, size = 80, hidden = false, fill = false }: { item: Item; size?: number; hidden?: boolean; fill?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (item.series === 'background' || !ref.current) return;
    const c = ref.current, ctx = c.getContext('2d')!; ctx.clearRect(0, 0, c.width, c.height);
    let px: [number, number, string][] = [];
    if (item.px) px = item.px;
    else if (item.pattern) px = MASK.map(([x, y]) => [x, y, y === 17 || (x > 25 && y === 13) ? item.trim! : item.pattern!(x, y)]);
    else if (item.fur) { drawStill(ctx, { fur: item.fur, clothing: null, accessory: null }, (c.width - 40 * Math.floor(c.width / 46)) / 2, 0, Math.floor(c.width / 46)); return; }
    const xs = px.map(p => p[0]), ys = px.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.max(1, Math.floor(Math.min(c.width / (x1 - x0 + 3), c.height / (y1 - y0 + 3))));
    const ox = Math.round((c.width - (x1 - x0 + 1) * s) / 2), oy = Math.round((c.height - (y1 - y0 + 1) * s) / 2);
    for (const [x, y, col] of px) { ctx.fillStyle = hidden ? '#F6C94F' : col; ctx.fillRect(ox + (x - x0) * s, oy + (y - y0) * s, s, s); }
  }, [item, hidden]);
  if (item.series === 'background') return THUMBS[item.scene!] ? <img src={THUMBS[item.scene!]} alt="" className="bg-thumb" style={{ width: size * 1.6, height: size }} /> : <span className="plain-thumb" style={{ width: size * 1.6, height: size }} />;
  return <canvas ref={ref} width={size * 2} height={size} className="pixelated" style={fill ? undefined : { width: size * 1.4, height: size * 0.7 }} />;
}

const GIFT = [
  '..rr..rr..', '...rrrr...', 'LLLLrrLLLL', 'LLLLrrLLLL', '.BBBrrBBB.', '.BBBrrBBB.', '.BBBrrBBB.', '.BBBrrBBB.', '.BBBrrBBB.', '.DDDrrDDD.',
];
/** The little pixel gift box in each series colour. */
export function GiftIcon({ series, size = 28 }: { series: SeriesId; size?: number }) {
  const s = SERIES[series];
  const col: Record<string, string> = { r: s.deep, L: lighten(s.colour), B: s.colour, D: s.deep };
  const px = size / 10;
  return <svg width={size} height={size} viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
    {GIFT.flatMap((row, y) => [...row].map((ch, x) => ch === '.' ? null : <rect key={x + ',' + y} x={x} y={y} width={1} height={1} fill={col[ch]} />))}
    <title>{s.box}</title>{px ? null : null}
  </svg>;
}
function lighten(hex: string) { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.round(v + (255 - v) * 0.35); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

export function FurSwatch({ item, size = 40 }: { item: Item; size?: number }) {
  const f = item.fur!;
  return <span className="fur-swatch" style={{ width: size, height: size, background: `linear-gradient(135deg, ${f.B} 0 55%, ${f.T} 55% 100%)` }} />;
}
