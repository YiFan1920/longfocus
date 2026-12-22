import { useRef } from 'react';
import cardArt from '../assets/box/card.webp';
import xmasCard from '../christmas/art/card.webp';   // XMAS
import { BOX_FRONT, XMAS_FRONT } from './BlindBox';
import { BOXES, RARITY, boxOf, oddsOf, type Item } from '../engine/items';
import { THUMBS } from '../scenes/images';
import { BiscuitCanvas, ItemArt, type Outfit } from './pixel';

const TWINKLES: [number, number, number][] = [[332, 96, 0], [78, 176, 1.1], [376, 318, 0.5], [146, 92, 1.7], [300, 226, 2.3], [62, 300, 0.8]];
const Star = ({ x, y, d }: { x: number; y: number; d: number }) =>
  <svg className="rc-twinkle" style={{ left: x - 7, top: y - 7, animationDelay: d + 's' }} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M7 0C7.6 4.6 9.4 6.4 14 7 9.4 7.6 7.6 9.4 7 14 6.4 9.4 4.6 7.6 0 7 4.6 6.4 6.4 4.6 7 0Z" fill="#fff" />
  </svg>;

/**
 * The reward card from Figma ("Reward card", 440 x 560): the card art is exported from Figma without its item,
 * and the item, its name and its odds are drawn on top. It flips in from the box cover, then shimmers.
 */
export function RewardCard({ item, outfit, width }: { item: Item; outfit: Outfit; width: number }) {
  const k = width / 440;
  const tilt = useRef<HTMLDivElement>(null);
  const r = RARITY[item.rarity], odds = oddsOf(item);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !tilt.current) return;
    const b = tilt.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
    tilt.current.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); tilt.current.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    tilt.current.style.setProperty('--gx', (50 + x * 60).toFixed(1) + '%');
  };
  const leave = () => { tilt.current?.style.setProperty('--rx', '0deg'); tilt.current?.style.setProperty('--ry', '0deg'); };

  let art: React.ReactNode;
  if (item.series === 'fur') art = <div className="rc-dog"><BiscuitCanvas outfit={outfit} anim="Tail wag" auto={false} scale={7} floor={false} /></div>;
  else if (item.series === 'background') art = <div className="rc-item rc-scene">{THUMBS[item.scene!] ? <img src={THUMBS[item.scene!]} alt="" /> : <span className="plain-thumb" />}</div>;
  else art = <div className="rc-item"><ItemArt item={item} size={150} fill /></div>;

  return <div className="rc-wrap" style={{ width: 440 * k, height: 560 * k }}>
    <div className="rc-scale" style={{ transform: `scale(${k})` }} onPointerMove={move} onPointerLeave={leave}>
      <div className="rc-tilt" ref={tilt}>
        <div className={'rc-flip r-' + item.rarity}>
          <div className="rc-face rc-front">
            <img className="rc-art" src={item.set ? xmasCard : cardArt} alt="" draggable={false} />{/* XMAS */}
            <div className="rc-glow" />
            {art}
            {TWINKLES.map(([x, y, d], i) => <Star key={i} x={x} y={y} d={d} />)}
            <div className="rc-name">
              <b>{item.name}</b>
              <small>{BOXES[boxOf(item)].name} series · {r.label} · 1 in {Math.round(100 / odds)}</small>
            </div>
            <div className="rc-shine" />
          </div>
          <div className="rc-face rc-back"><img src={item.set ? XMAS_FRONT : BOX_FRONT} alt="" draggable={false} /></div>
        </div>
      </div>
    </div>
  </div>;
}
