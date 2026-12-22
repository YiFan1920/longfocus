import { useEffect, useMemo, useState } from 'react';
import front from '../assets/box/front.webp';
import side from '../assets/box/side.webp';
import top from '../assets/box/top.webp';
import xFront from '../christmas/art/front.webp';   // XMAS
import xSide from '../christmas/art/side.webp';   // XMAS
import xTop from '../christmas/art/top.webp';   // XMAS
import { PixelBow } from '../christmas/Festive';   // XMAS
import { SERIES, type BoxId } from '../engine/items';

export const BOX_FRONT = front, XMAS_FRONT = xFront;

/** Window size, kept up to date, for fitting the big illustrations on small screens. */
export function useViewport() {
  const [v, setV] = useState(() => ({ w: innerWidth, h: innerHeight }));
  useEffect(() => { const f = () => setV({ w: innerWidth, h: innerHeight }); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return v;
}

/** The ring of little blue pixels around the box (Figma "Pixel burst"). Centre and radius are in box-frame units. */
function PixelBurst() {
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + (i % 2) * 0.09, r = 236 + ((i * 37) % 5) * 9;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 1.02, d: ((i * 7) % 13) / 13 * 2.4, s: i % 5 === 0 ? 10 : 8 };
  }), []);
  return <div className="bbox-burst" aria-hidden="true">
    {bits.map((b, i) => <i key={i} style={{ '--x': b.x + 'px', '--y': b.y + 'px', animationDelay: `-${b.d}s`, width: b.s, height: b.s } as React.CSSProperties} />)}
  </div>;
}

export type BoxMode = 'float' | 'idle' | 'shake' | 'open';

/**
 * The LongFocus blind box from Figma ("Blind Box Package"), rebuilt in 3D from its three exported faces.
 * Drawn in the Figma frame's own 560 x 660 units, then scaled to `height`.
 *  float: gentle hover (onboarding) · idle: waits with a little wiggle · shake: about to burst · open: the lid flies off.
 */
export function BlindBox({ height, mode, burst = false, onClick, label = 'Blind box', series }:
  { height: number; mode: BoxMode; burst?: boolean; onClick?: () => void; label?: string; series?: BoxId }) {
  const k = height / 660, xmas = series === 'christmas';   // XMAS
  const art = xmas ? { front: xFront, side: xSide, top: xTop } : { front, side, top };   // XMAS
  const inner = <div className="bbox-frame" style={{ transform: `scale(${k})` }}>
    {burst && <PixelBurst />}
    <div className="bbox-shadow" />
    <div className="bbox-beams" />
    <div className="bbox-scene">
      <div className="bbox-motion">
        <div className="bbox-cube">
          <div className="bbox-face bbox-front">
            <img src={art.front} alt="" draggable={false} />
            {series && series !== 'clothing' && series !== 'christmas' && <span className="bbox-sticker" style={{ '--c': SERIES[series].colour, '--d': SERIES[series].deep, '--s': SERIES[series].soft } as React.CSSProperties}>{SERIES[series].name}<br />series</span>}
          </div>
          <img className="bbox-face bbox-side" src={art.side} alt="" draggable={false} />
          {/* The top: two flaps joined by the "LIFT HERE" tear strip. Tearing the strip lets the flaps swing open. */}
          <div className="bbox-face bbox-topplane">
            <div className="bbox-light" />
            <div className="bbox-flap flap-back"><i style={{ backgroundImage: `url(${art.top})` }} /><b /></div>
            <div className="bbox-flap flap-front"><i style={{ backgroundImage: `url(${art.top})` }} /><b /></div>
            <div className="bbox-strip"><i style={{ backgroundImage: `url(${art.top})` }} /><b /></div>
          </div>
          {xmas && <div className="bbox-bow"><PixelBow size={11} /></div>}{/* XMAS */}
        </div>
      </div>
    </div>
  </div>;
  const cls = 'bbox bbox-' + mode + (xmas ? ' bbox-xmas' : '');   // XMAS
  const size = { width: 560 * k, height: 660 * k };
  return onClick
    ? <button className={cls} style={size} onClick={onClick} aria-label={label} disabled={mode === 'shake' || mode === 'open'}>{inner}</button>
    : <div className={cls} style={size} role="img" aria-label={label}>{inner}</div>;
}
