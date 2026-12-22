// The Christmas blind box: nine limited items, drawn on Biscuit's own pixel grid.
// Accessories and clothing share one box, so each item says which it is (series) and that it belongs to the Christmas set.
import type { Item, Px } from './items';

/** Pixel art written as rows of letters: each letter is a colour in the palette, anything else is empty. */
const art = (x0: number, y0: number, rows: string[], pal: Record<string, string>): Px =>
  rows.flatMap((r, y) => [...r].flatMap((ch, x) => pal[ch] ? [[x0 + x, y0 + y, pal[ch]] as [number, number, string]] : []));
/** Colour every pixel of Biscuit's body that clothing covers. */
const suit = (f: (x: number, y: number) => string): Px => {
  const out: Px = [];
  for (let y = 10; y <= 17; y++) for (let x = 11; x <= (y < 14 ? 25 : 33); x++) if (!(x === 33 && y === 17)) out.push([x, y, f(x, y)]);
  return out;
};
const R = '#D9473F', R2 = '#B4322F', G = '#3F8A5B', G2 = '#2F6E47', Y = '#F6C94F', Y2 = '#FFF0B8', W = '#FFFDF7';
const FLAKE = ['c.c.c...', '.ccc....', 'cc.cc.c.', '.ccc....', 'c.c.c...'];
const DOTS: Record<number, string> = { 15: '#E4564E', 16: '#E4564E', 19: '#5FAE74', 20: '#5FAE74', 23: '#F2A0B4', 24: '#F2A0B4' };

export const CHRISTMAS: Item[] = [
  { id: 'reindeer', name: 'Reindeer Antlers', series: 'accessory', set: 'christmas', rarity: 'regular', px: [
    ...art(25, -5, ['b..b......b..b', 'b.bb......bb.b', 'bbb.b....b.bbb', '..bbb....bbb..', '...dd....dd...', '....d....d....', '...RRRRRRRR...'], { b: '#A9713F', d: '#8A5830', R }),
    ...art(39, 5, ['hR', 'RR'], { h: '#FF8F86', R: '#E8352F' })] },
  { id: 'earmuffs', name: 'Snowball Earmuffs', series: 'accessory', set: 'christmas', rarity: 'regular',
    px: art(25, 1, ['...rrrrrrr.', '..rr.....r.', '..www......', '.wwwww.....', 'wwwwwwp....', 'wwwwwwp....', 'pwwwwpp....', '.pwwpp.....', '..ppp......'], { r: R, w: W, p: '#EFB9C2' }) },
  { id: 'elf-hat', name: 'Elf Hat', series: 'accessory', set: 'christmas', rarity: 'regular',
    px: art(26, -6, ['....gg....', '....gggg..', '...ggg..yy', '...gggg.yy', '..gdgggg..', '..gdggggg.', '.ggdggggg.', 'RRRRRRRRRR', 'rR.RR.RR.R'], { g: G, d: G2, y: Y, R, r: R2 }) },
  { id: 'snowflake-sweater', name: 'Snowflake Sweater', series: 'clothing', set: 'christmas', rarity: 'regular', trim: '#2B4377',
    pattern: (u, v) => v === 10 || v === 16 ? R : FLAKE[v - 11]?.[(u + 3) % 8] === 'c' ? '#FBF4E6' : '#3E5C9C' },
  { id: 'candy-cane', name: 'Candy Cane Sweater', series: 'clothing', set: 'christmas', rarity: 'regular', trim: R2,
    pattern: (u, v) => { const t = (u + v) % 6; return t < 3 ? W : t === 5 ? '#C93B38' : '#E4564E'; } },
  { id: 'tree-hat', name: 'Little Tree Hat', series: 'accessory', set: 'christmas', rarity: 'rare',
    px: art(27, -6, ['....y....', '...yYy...', '....g....', '...gRg...', '..ggggg..', '...gdb...', '..gyggdg.', '.ggggRgg.', 'dgbggggyd'], { y: Y, Y: Y2, g: G, d: G2, R: '#F0645A', b: '#8FC3F2' }) },
  { id: 'santa-suit', name: 'Santa Suit', series: 'clothing', set: 'christmas', rarity: 'rare', px: suit((x, y) => {
    if (y === 17) return x % 2 ? '#EFE6DA' : W;
    if (x === 11 || x >= 32 || (y === 16 && x % 3 === 0)) return W;
    if (x >= 18 && x <= 20) return y >= 12 && y <= 14 && !(x === 19 && y === 13) ? Y : '#2B2622';
    return y >= 15 ? '#C23B36' : R;
  }) },
  { id: 'gingerbread', name: 'Gingerbread Costume', series: 'clothing', set: 'christmas', rarity: 'super', px: [
    ...suit((x, y) => {
      if (y === 17) return '#8F5426';
      if ((y === 16 && x % 4 < 2) || (y === 15 && x % 4 >= 2) || (x === 12 && y < 15 && y % 2)) return W;
      return (y === 12 || y === 13) && DOTS[x] ? DOTS[x] : '#C07A3E';
    }),
    ...art(26, 0, ['..ccccccc.', '.cccccccccc', 'ccWcWcWcWcW', 'cW.........', 'cc.........', 'cW.........', 'cc.........', 'cW.........', 'cc.........', 'cW.........'], { c: '#C07A3E', W })] },
  { id: 'snow-angel', name: 'Snow Angel', series: 'clothing', set: 'christmas', rarity: 'secret', px: [
    ...suit((x, y) => y === 17 ? '#E9C25A' : (x + y * 2) % 5 === 0 ? '#C6DBF5' : '#F4F8FF'),
    ...art(11, 0, ['..oo........', '.owwoo......', 'owwwwwoo....', '.owwwwwwoo..', '..owwwwwwwo.', '.oowwwwwwwwo', 'owwwwwwwwwwo', '.oowwwwwwwwo', '...oowwwwwwo', '..owwwwwwwo.', '...ooowwwwo.', '......oooo..'], { w: '#FFFFFF', o: '#A9C4E8' }),
    ...art(28, -4, ['.yyyyy.', 'y.....y', '.yYYyy.'], { y: Y, Y: Y2 })] },
];
