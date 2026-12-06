import { useMemo } from 'react';

const COLS = ['#EEE8DF', '#E6DED2', '#F3EFE8', '#DED5C8'];

/** The soft beige pixel clusters in the top-left and bottom-right corners of the Figma screens. */
export function PixelCorners() {
  const rects = useMemo(() => {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const out: { x: number; y: number; c: string }[] = [];
    for (let gy = 0; gy < 18; gy++) for (let gx = 0; gx < 24; gx++) {
      const d = Math.hypot(gx / 24, gy / 18);
      if (rnd() < Math.max(0, 1 - d * 1.15) ** 1.6 * 0.75) out.push({ x: gx * 12, y: gy * 12, c: COLS[Math.floor(rnd() * COLS.length)] });
    }
    return out;
  }, []);
  const svg = (cls: string) => <svg className={'pixel-corner ' + cls} width="288" height="216" viewBox="0 0 288 216" shapeRendering="crispEdges" aria-hidden="true">
    {rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width="12" height="12" fill={r.c} />)}
  </svg>;
  return <>{svg('tl')}{svg('br')}</>;
}
