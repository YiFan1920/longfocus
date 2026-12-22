// Small Christmas pieces: pixel bow, pixel tree, paw print and falling pixel snow.
import { useEffect, useRef } from 'react';

const BOW = ['.RRRR.....RRRR.', 'RRhhRRR.RRRhhRR', 'RhRRRRRRRRRRRhR', 'RRRRdRRhRRdRRRR', 'RRRddRRRRRddRRR', '.RRRRRdRdRRRRR.', '..RRR.RRR.RRR..', '....RRR.RRR....', '...RRR...RRR...', '...Rd.....dR...'];
const TREE = ['....y....', '....g....', '...wgg...', '...ggg...', '..gggdg..', '..wwggg..', '.ggggggd.', '...ggg...', '..wggggd.', '.ggggggg.', '.wwwggggd', 'ggggggggd', '....t....', '....t....'];
const PAW = ['..X..X..', '..X..X..', 'X......X', 'X.XXXX.X', '.XXXXXX.', '.XXXXXX.', '..XXXX..'];
const COL: Record<string, string> = { R: '#D9473F', h: '#F58A7F', d: '#A82D2B', g: '#4E9A6C', w: '#FFFFFF', t: '#7A4E2E', y: '#F6C94F', X: 'currentColor' };

function Pixels({ rows, size, col = COL }: { rows: string[]; size: number; col?: Record<string, string> }) {
  const w = rows[0].length, h = rows.length;
  return <svg width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" style={{ display: 'block' }}>
    {rows.flatMap((r, y) => [...r].map((c, x) => col[c] ? <rect key={x + ',' + y} x={x} y={y} width={1.02} height={1.02} fill={col[c]} /> : null))}
  </svg>;
}
const TREE_COL = { ...COL, d: '#33724E' };
export const PixelBow = ({ size }: { size: number }) => <Pixels rows={BOW} size={size} />;
export const PixelTree = ({ size }: { size: number }) => <Pixels rows={TREE} size={size} col={TREE_COL} />;
export const PawPrint = ({ size }: { size: number }) => <Pixels rows={PAW} size={size} />;

/** Slow pixel snow over the whole area behind it. Stands still for people who prefer less motion. */
export function Snow({ colour = '#FFFFFF', density = 1 }: { colour?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let flakes: { x: number; y: number; s: number; v: number; k: number; a: number }[] = [], raf = 0, last = 0;
    const draw = (t: number) => {
      g.clearRect(0, 0, c.width, c.height); g.fillStyle = colour;
      for (const f of flakes) { g.globalAlpha = f.a; g.fillRect(Math.round(f.x + Math.sin(t / 1900 + f.k) * 14), Math.round(f.y), f.s, f.s); }
    };
    const fit = () => {
      c.width = c.clientWidth; c.height = c.clientHeight;
      const n = Math.min(150, Math.round(c.width * c.height / 9500 * density));
      flakes = Array.from({ length: n }, () => { const s = 3 + Math.floor(Math.random() * 4); return { x: Math.random() * c.width, y: Math.random() * c.height, s, v: 9 + s * 5 + Math.random() * 8, k: Math.random() * 7, a: .3 + Math.random() * .6 }; });
      draw(0);
    };
    const loop = (t: number) => {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      for (const f of flakes) { f.y += f.v * dt; if (f.y > c.height) { f.y = -8; f.x = Math.random() * c.width; } }
      draw(t); raf = requestAnimationFrame(loop);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    if (!calm) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [colour, density]);
  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}
