// Biscuit: a layered pixel dachshund. Every pose is rebuilt from parts (body, head, ear, eyes, legs, tail),
// so any fur, clothing or accessory moves with him. Coordinates are in "dog pixels"; draw() scales them.
/* eslint-disable */
const K = (x, y) => x + ',' + y;
const $ = id => document.getElementById(id);
const rectInto = (m, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.set(K(x, y), { x, y, c, u: x, v: y }); };
const ptsInto = (m, list, c) => { for (const [x, y] of list) m.set(K(x, y), { x, y, c, u: x, v: y }); };

// ---------------- today's Biscuit, split into parts ----------------
const BODY = new Map();
rectInto(BODY, 6, 10, 33, 17, 'B'); ['6,10', '33,10', '33,17'].forEach(k => BODY.delete(k));
rectInto(BODY, 27, 7, 31, 9, 'B');                       // hidden neck filler (shows only when the head lifts)
rectInto(BODY, 31, 13, 32, 14, 'T'); rectInto(BODY, 13, 17, 21, 17, 'T'); ptsInto(BODY, [[9, 16]], 'T');
const HEAD = new Map();
rectInto(HEAD, 27, 2, 35, 9, 'B'); HEAD.delete('27,2'); HEAD.delete('35,2'); rectInto(HEAD, 33, 10, 35, 10, 'B');
rectInto(HEAD, 35, 5, 38, 9, 'B'); HEAD.delete('38,9');
rectInto(HEAD, 33, 7, 38, 8, 'T'); rectInto(HEAD, 33, 9, 37, 9, 'T'); rectInto(HEAD, 34, 10, 36, 10, 'T');
const EAR = new Map();
const EARS = { 3: [27, 29], 4: [26, 30], 5: [26, 30], 6: [26, 30], 7: [26, 30], 8: [26, 30], 9: [26, 30], 10: [26, 30], 11: [27, 30], 12: [28, 30], 13: [29, 30] };
for (const y in EARS) rectInto(EAR, EARS[y][0], +y, EARS[y][1], +y, 'K');
const NOSE = [[39, 5], [40, 5], [39, 6], [40, 6]];
const EYES = {
  idle: [[32, 4, 'N'], [32, 5, 'N']],
  blink: [[31, 5, 'N'], [32, 5, 'N'], [33, 5, 'N']],
  happy: [[31, 5, 'N'], [32, 4, 'N'], [33, 5, 'N']],
  content: [[31, 4, 'N'], [32, 5, 'N'], [33, 4, 'N']],
  focus: [[32, 5, 'N'], [33, 5, 'N']],
  puppy: [[32, 4, 'w'], [33, 4, 'N'], [32, 5, 'N'], [33, 5, 'N']],
  sleep: [[31, 5, 'N'], [32, 5, 'N'], [33, 5, 'N']]
};
const MOUTH = {
  tongue: [[35, 10, 'p'], [35, 11, 'p'], [36, 11, 'p']],
  yawn: [[34, 10, 'N'], [35, 10, 'N'], [36, 10, 'N'], [33, 11, 'T'], [34, 11, 'T'], [35, 11, 'p'], [36, 11, 'p'], [37, 11, 'T'], [34, 12, 'T'], [35, 12, 'T'], [36, 12, 'T']]
};
const TAIL = { 3: [3, 3], 4: [3, 4], 5: [3, 4], 6: [3, 4], 7: [4, 5], 8: [4, 5], 9: [5, 6] };
const LEGS_STAND = [[6, 18, 8, 18, 'B'], [5, 19, 8, 19, 'T'], [10, 18, 12, 19, 'B'], [10, 20, 13, 20, 'T'], [25, 18, 27, 18, 'B'], [25, 19, 28, 19, 'T'], [29, 18, 31, 19, 'B'], [29, 20, 32, 20, 'T']];
const MASK = []; for (let y = 10; y <= 13; y++) for (let x = 11; x <= 25; x++) MASK.push([x, y]); for (let y = 14; y <= 17; y++) for (let x = 11; x <= 33; x++) if (!(x === 33 && y === 17)) MASK.push([x, y]);
const NECK = [29, 10];
const BOOK = { b: '#3F5FB5', e: '#FBF6EA', f: '#D9CFBF' };

// ---------------- transforms (nearest-neighbour, pixel-centred) ----------------
function mkT(rot, px, py, dx, dy) {
  // pixel-art "rotation": shift whole columns up/down (a shear). Columns stay intact, so stripes and faces stay clean.
  const t = Math.tan((rot || 0) * Math.PI / 180);
  return {
    rot: rot || 0, dx, dy,
    f: (x, y) => [x + dx, y + (x + 0.5 - px) * t + dy],
    inv: (X, Y) => { const x = X - dx; return [x, Y - dy - (x + 0.5 - px) * t]; }
  };
}
function apply(src, T, out, tag) {
  if (!src.size) return;
  if (!T.rot) { const ox = Math.round(T.dx), oy = Math.round(T.dy); for (const c of src.values()) out.push({ ...c, x: c.x + ox, y: c.y + oy, tag }); return; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of src.values()) { const [X, Y] = T.f(c.x, c.y); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  for (let Y = Math.floor(y0) - 1; Y <= Math.ceil(y1) + 1; Y++) for (let X = Math.floor(x0) - 1; X <= Math.ceil(x1) + 1; X++) {
    const [sx, sy] = T.inv(X, Y); const c = src.get(K(Math.round(sx), Math.round(sy)));
    if (c) out.push({ ...c, x: X, y: Y, tag });
  }
}

// ---------------- build one frame ----------------
function build(p, prev, outfit) {
  const bodyT = p.body ? mkT(p.body.rot, ...(p.body.pivot || [8, 17]), p.body.dx || 0, p.body.dy || 0) : mkT(0, 0, 0, 0, 0);
  // body (+ breath + tail) in source space
  const body = new Map(BODY);
  if (p.breathe) rectInto(body, 12, 9, 24, 9, 'B');
  if (p.tail === 'flat' || p.tail === 'thump') { const up = p.tail === 'thump' ? 1 : 0; rectInto(body, 0, 11 - up, 5, 11 - up, 'B'); rectInto(body, 1, 12 - up, 6, 12 - up, 'B'); }
  else for (const y in TAIL) { const s = Math.round((p.tail || 0) * (9 - y) / 6); for (let x = TAIL[y][0]; x <= TAIL[y][1]; x++) body.set(K(x + s, +y), { x: x + s, y: +y, c: 'B', u: x, v: +y }); }
  // clothing: patterned sweaters fill the body mask; costume art is pinned to the body (and its hood or antennae to the head)
  const sw = new Map(), swHead = new Map(); const clo = outfit && outfit.clothing;
  if (clo && clo.pattern) {
    const m = MASK.slice(); if (p.breathe) for (let x = 12; x <= 24; x++) m.push([x, 9]);
    const ms = new Set(m.map(([x, y]) => K(x, y)));
    for (const [x, y] of m) if (body.has(K(x, y))) sw.set(K(x, y), { x, y, c: !ms.has(K(x, y + 1)) ? clo.trim : clo.pattern(x, y), u: x, v: y, hex: true });
  } else if (clo && clo.px) {
    for (const [x, y, c] of clo.px) (onHead(x, y) ? swHead : sw).set(K(x, y), { x, y, c, u: x, v: y, hex: true });
  }
  // head attaches to the neck wherever the body puts it
  const [nx, ny] = bodyT.f(...NECK);
  const h = p.head || {};
  const headT = mkT(h.rot || 0, NECK[0], NECK[1], nx - NECK[0] + (h.dx || 0), ny - NECK[1] + (h.dy || 0));
  const head = new Map(HEAD);
  for (const [x, y] of NOSE) head.set(K(x, y + (p.nose || 0)), { x, y: y + (p.nose || 0), c: 'N', u: x, v: y });
  if (p.mouth) for (const [x, y, c] of MOUTH[p.mouth]) head.set(K(x, y), { x, y, c, u: x, v: y });
  // ear lags one frame behind the head, plus any flop
  const lag = Math.max(-1, Math.min(1, Math.round(((prev && prev.head && prev.head.dy) || 0) - (h.dy || 0))));
  const ed = lag + ((p.ear && p.ear.dy) || 0);
  const ear = new Map(); for (const c of EAR.values()) ear.set(K(c.x, c.y + ed), { ...c, y: c.y + ed });
  const eyes = new Map(); for (const [x, y, c] of EYES[p.eyes || 'idle']) eyes.set(K(x, y), { x, y, c, u: x, v: y });
  const hatM = new Map(); const acc = outfit && outfit.accessory; if (acc) for (const [x, y, c] of acc.px) hatM.set(K(x, y), { x, y, c, u: x, v: y, hex: true });

  const out = { back: [], bodyB: [], bodyS: [], front: [], head: [], hat: [], props: [], anchors: {} };
  legs(p, bodyT, out);
  apply(body, bodyT, out.bodyB, 'base');
  apply(sw, bodyT, out.bodyS, 'sw');
  apply(head, headT, out.head, 'base');
  apply(ear, headT, out.head, 'base');
  apply(eyes, headT, out.head, 'base');
  apply(swHead, headT, out.head, 'sw');
  apply(hatM, headT, out.hat, 'hat');
  const A = (x, y) => headT.f(x, y).map(Math.round);
  out.anchors = { hat: A(31, 1), heart: A(31, -1), zzz: A(37, 2), q: A(34, -3), nose: A(41, 7) };
  if (p.book !== undefined) { book(p.book, out.props); pencil(out.props); }
  return out;
}
function legs(p, T, out) {
  const add = (arr, x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) arr.push({ x, y, c, u: x, v: y }); };
  const dy = Math.round((p.body && p.body.dy) || 0), kind = p.legs || 'stand';
  if (kind === 'stand' || kind === 'read' || kind === 'scratch') {
    for (const [a, b, c, d, col] of LEGS_STAND) { if (kind !== 'stand' && a === 29) continue; add(out.back, a, b + dy, c, d + dy, col); }
    if (kind === 'read') { add(out.front, 30, 17, 32, 18, 'B'); add(out.front, 33, 16, 35, 17, 'B'); add(out.front, 36, 15, 37, 16, 'T'); }
    if (kind === 'scratch') { const [px, py] = p.paw; const steps = 6; for (let i = 0; i <= steps; i++) { const x = Math.round(30 + (px - 30) * i / steps), y = Math.round(17 + (py - 17) * i / steps); add(out.front, x, y, x + 1, y + 1, 'B'); } add(out.front, px, py, px + 1, py + 1, 'T'); }
  } else if (kind === 'tuck') { add(out.back, 6, 18 + dy, 10, 18 + dy, 'T'); add(out.front, 31, 18 + dy, 36, 18 + dy, 'T'); }
  else if (kind === 'sit') {
    // rear sits on the ground, front legs stay their normal short length
    for (const [a, b, c, d, col] of LEGS_STAND) if (a >= 25) add(out.back, a, b, c, d, col);
    const [rx, ry] = T.f(9, 17).map(Math.round);
    add(out.front, rx, Math.min(ry, 18), rx + 4, 19, 'B'); add(out.front, rx + 1, Math.min(ry, 18) - 1, rx + 3, Math.min(ry, 18) - 1, 'B'); add(out.front, rx + 3, 20, rx + 6, 20, 'T'); add(out.back, rx + 6, 20, rx + 8, 20, 'U');
  } else if (kind === 'bow') {
    // short dachshund legs: back legs only a pixel or two longer, front paws reach forward a little
    const [hx, hy] = T.f(11, 17).map(Math.round), [jx, jy] = T.f(7, 17).map(Math.round);
    add(out.back, jx - 1, jy + 1, jx + 1, 18, 'B'); add(out.back, jx - 2, 19, jx + 1, 19, 'T');
    add(out.back, hx - 1, hy + 1, hx + 1, 19, 'B'); add(out.back, hx - 1, 20, hx + 2, 20, 'T');
    add(out.back, 27, 19, 30, 19, 'B'); add(out.back, 31, 19, 32, 19, 'U');
    add(out.front, 30, 19, 33, 20, 'B'); add(out.front, 34, 19, 35, 20, 'T');
  }
}
const BOOKART = {
  base: ['..eeee..eeee..', '.eeeeeggeeeee.', '.ellleggellle.', '.eeeeeggeeeee.', '.ellleggellle.', 'bddddd..dddddb', 'bbbbbbBBbbbbbb'],
  lift: ['.........ee...', '........eeee..', '.......geeel..', '........eel...'],
  up: ['.......e', '......le', '......le', '.......g'],
  land: ['..eeee........', '.eeeeegg......', '.ellleg.......']
};
const BOOKCOL = { e: '#FFFDF7', l: '#CFC4B0', g: '#B9AD96', d: '#E8DCC6', b: '#4A68C2', B: '#2E4791' };
function pencil(arr) {
  const rows = [['#F2A0B4', '#BFC5CC', '#F6C94F', '#F6C94F', '#F6C94F', '#F6C94F', '#F6C94F', '#E8C9A0', '#3A3431'],
                ['#E28AA0', '#A7AEB6', '#E0AE2E', '#E0AE2E', '#E0AE2E', '#E0AE2E', '#E0AE2E', '#D4B080', null]];
  rows.forEach((r, y) => r.forEach((c, x) => { if (c) arr.push({ x: 15 + x, y: 19 + y, c, hex: true }); }));
}
function book(state, arr) {
  const put = (rows, x0, y0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') arr.push({ x: x0 + x, y: y0 + y, c: BOOKCOL[ch], hex: true }); }));
  const X = 32, Y = 14;
  put(BOOKART.base, X, Y);
  if (state === 1) put(BOOKART.lift, X, Y - 2);
  if (state === 2) put(BOOKART.up, X, Y - 3);
  if (state === 3) put(BOOKART.land, X, Y);
}

// ---------------- the animations ----------------
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const WW = (i, a) => a[i % a.length];
const ANIM = {
  Idle: { fps: 10, loop: seq(16, i => ({ head: { dy: WW(i, [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]) }, breathe: i >= 3 && i <= 9, tail: WW(i, [0, 0, 1, 1, 1, 0, 0, -1, -1, -1, 0, 0, 1, 1, 0, 0]), ear: { dy: i === 13 ? -1 : 0 }, blinkable: true })), note: 'Breathes, bobs, ear twitches; blinks at random' },
  'Tail wag': { fps: 14, loop: seq(12, i => ({ tail: WW(i, [-2, -1, 1, 2, 2, 1, -1, -2, -2, -1, 1, 2]), eyes: 'happy', mouth: 'tongue', head: { dy: WW(i, [0, 0, -1, -1, 0, 0, 0, 0, -1, -1, 0, 0]) } })), note: 'Happy eyes, tongue out, tail going' },
  Pet: { fps: 12, once: [
    ...seq(4, i => ({ head: { rot: [0, 0, -2, -4][i] }, eyes: 'idle', tail: [0, 1, 1, 2][i] })),
    ...seq(14, i => ({ head: { rot: WW(i, [-8, -10, -10, -8, -7, -7]), dy: -1 }, ear: { dy: 1 }, eyes: 'content', mouth: i > 4 ? 'tongue' : null, tail: i % 2 ? -2 : 2, spawn: [1, 5, 9, 13].includes(i) ? 'heart' : null })),
    ...seq(4, i => ({ head: { rot: [-6, -4, -2, 0][i] }, eyes: 'happy', mouth: 'tongue', tail: i % 2 ? -2 : 2 })),
    ...seq(4, i => ({ head: { dy: [-1, 0, -1, 0][i] }, eyes: 'happy', mouth: 'tongue', tail: [2, -2, 1, 0][i] }))
  ], note: 'Leans into your pat, eyes close, hearts' },
  'Head tilt': { fps: 12, once: seq(20, i => ({ head: { rot: [0, -4, -9, -13, -15, -15, -15, -15, -15, -15, -15, -15, -14, -10, -6, -2, 0, 0, 0, 0][i] }, ear: { dy: i >= 4 && i <= 12 ? 1 : 0 }, eyes: i === 9 || i === 10 ? 'blink' : 'idle', tail: i > 15 ? (i % 2 ? -2 : 2) : 0 })), note: 'Curious tilt with a floppy ear' },
  Scratch: { fps: 12, once: seq(22, i => {
    const paws = [[31, 15], [32, 13], [32, 12]], rub = [[32, 12], [31, 11]];
    const paw = i < 3 ? paws[i] : i <= 16 ? rub[i % 2] : paws[Math.max(0, 19 - i)] || [31, 15];
    return { legs: i <= 19 ? 'scratch' : 'stand', paw, head: { rot: i < 3 ? i * 3 : i <= 16 ? 9 : Math.max(0, 9 - (i - 16) * 3) }, ear: { dy: i >= 3 && i <= 16 ? i % 2 : 0 }, eyes: i >= 3 && i <= 16 ? 'content' : i > 16 ? 'happy' : 'idle', tail: i >= 3 && i <= 16 ? (i % 2 ? 1 : -1) : 0 };
  }), note: 'Front paw rubs his ear, eyes squeezed shut' },
  Studying: { fps: 10, loop: seq(24, i => {
    const turn = i >= 17 && i <= 22;
    return { book: turn ? [1, 2, 3, 3, 0, 0][i - 17] : 0, legs: turn && i <= 20 ? 'read' : 'stand', head: { rot: turn ? [6, 5, 5, 6, 8, 8][i - 17] : WW(i, [8, 8, 8, 9, 9, 9]), dy: 1 }, eyes: turn && i >= 20 ? 'happy' : 'focus', tail: turn && i >= 20 ? (i % 2 ? -2 : 2) : 0, blinkable: !turn };
  }), note: 'Reads and nods with a pencil by his paws, turns a page' },
  'Sit (puppy eyes)': { fps: 12, intro: seq(6, i => ({ body: { rot: [0, -2, -3, -5, -7, -8][i], pivot: [30, 17] }, legs: i < 2 ? 'stand' : 'sit', head: { rot: [0, 0, -1, -2, -3, -4][i], dy: i > 3 ? -1 : 0 }, eyes: 'idle', tail: 0 })),
    loop: seq(16, i => ({ body: { rot: -8, pivot: [30, 17] }, legs: 'sit', head: { dy: -1, rot: WW(i, [-4, -4, -4, -4, -6, -10, -12, -12, -12, -12, -10, -6, -4, -4, -4, -4]) }, ear: { dy: i >= 6 && i <= 10 ? 1 : 0 }, eyes: 'puppy', tail: WW(i, [0, 1, 2, 1, 0, -1, -2, -1]), blinkable: true })), loopFps: 8, note: 'Sits down, big eyes, little head tilt' },
  'Stretch & yawn': { fps: 12, once: [
    ...seq(5, i => ({ body: { rot: [0, 2, 3, 5, 6][i], pivot: [30, 17], dy: i > 1 ? 1 : 0 }, legs: i < 2 ? 'stand' : 'bow', head: { rot: [0, 2, 4, 5, 5][i], dy: [0, 1, 1, 2, 2][i], dx: i > 1 ? 1 : 0 }, eyes: i === 4 ? 'blink' : 'idle' })),
    ...seq(4, i => ({ body: { rot: 6, pivot: [30, 17], dy: 1 }, legs: 'bow', head: { rot: 5, dy: 2, dx: 1 }, eyes: 'blink', tail: i % 2 ? -2 : 2 })),
    ...seq(6, i => ({ body: { rot: 6, pivot: [30, 17], dy: 1 }, legs: 'bow', head: { rot: [-4, -8, -12, -12, -12, -8][i], dy: 1, dx: 1 }, eyes: 'blink', mouth: i >= 1 && i <= 4 ? 'yawn' : null })),
    ...seq(5, i => ({ body: { rot: [4, 3, 1, 0, 0][i], pivot: [30, 17], dy: i < 2 ? 1 : 0 }, legs: i < 3 ? 'bow' : 'stand', head: { rot: [-4, 0, 0, 0, 0][i], dy: [2, 1, 0, 0, 0][i] }, eyes: 'idle' })),
    ...seq(4, i => ({ head: { dy: [-1, 0, -1, 0][i] }, ear: { dy: [1, 0, 1, 0][i] }, eyes: 'happy', tail: i % 2 ? -2 : 2 }))
  ], note: 'Play bow, big yawn, happy shake' },
  Sleep: { fps: 10, intro: seq(10, i => ({ body: { dy: [0, 0, 1, 2, 2, 2, 2, 2, 2, 2][i] }, legs: i < 2 ? 'stand' : i === 2 ? 'stand' : 'tuck', head: { dy: [0, 1, 1, 1, 2, 3, 3, 3, 3, 3][i], rot: [0, 0, 1, 2, 3, 4, 4, 4, 4, 4][i] }, ear: { dy: i >= 6 ? 1 : 0 }, eyes: i < 1 ? 'idle' : i < 6 ? 'blink' : 'sleep', tail: i >= 4 ? 'flat' : 0 })),
    loop: seq(16, i => ({ body: { dy: 2 }, legs: 'tuck', breathe: i < 8, head: { dy: i < 8 ? 3 : 3, rot: 4 }, ear: { dy: 1 }, eyes: 'sleep', tail: i === 12 || i === 13 ? 'thump' : 'flat', spawn: i === 0 || i === 8 ? 'zzz' : null })), loopFps: 5, note: 'Lies down, belly breathes, tail thumps' }
};
const onHead = (x, y) => x >= 25 && y <= 9;
export const ANIMS = ANIM;
const BASE_COL = { N: '#121010', p: '#E98A9B', w: '#FFFFFF' };
function colour(c, fur) {
  if (c.hex) return c.c;
  if (c.c === 'B' || c.c === 'K' || c.c === 'T' || c.c === 'U') {
    const pat = fur.pattern && (c.c === 'B') ? fur.pattern(c.u, c.v) : null;
    if (pat) return pat;
    if (c.c === 'U') return fur.T;
    return fur[c.c];
  }
  return BASE_COL[c.c] || '#000';
}
const SPR = { heart: [['XX.XX', 'XXXXX', '.XXX.', '..X..'], '#F2879E', 1.4], zzz: [['XXXX', '..X.', '.X..', 'XXXX'], '#8FA9D8', 2.4] };

/** One Biscuit on screen: call play(name), then tick(dt) and draw(ctx, ...) every frame. */
export class Biscuit {
  constructor(start = 'Idle') { this.queue = []; this.loopName = 'Idle'; this.parts = []; this.prev = null; this.clock = 0; this.nextBlink = 2; this.blinkUntil = 0; this.auto = null; this.play(start); }
  _start(name, part, fps) { this.cur = { name, part, t0: this.clock, fps, lastI: -1 }; }
  _frames(c) { const a = ANIM[c.name]; return c.part === 'exit' ? (a.intro || []).slice().reverse() : (a[c.part] || []); }
  _next() { const q = this.queue.shift(); if (q) this._start(...q); else { const a = ANIM[this.loopName]; this._start(this.loopName, 'loop', a.loopFps || a.fps); } }
  /** Play an animation by name. Looping ones become the new resting loop; one-shots return to it. */
  play(name) {
    const a = ANIM[name]; if (!a) return;
    const cur = this.cur && ANIM[this.cur.name];
    const leaving = this.cur && cur.intro && this.cur.name !== name && this.cur.part !== 'exit';
    this.queue = [];
    if (a.once) this.queue.push([name, 'once', a.fps]);
    else { if (a.intro) this.queue.push([name, 'intro', a.fps]); this.queue.push([name, 'loop', a.loopFps || a.fps]); this.loopName = name; }
    if (leaving && !(a.once && name === 'Pet')) this.queue.unshift([this.cur.name, 'exit', cur.fps]);
    this._next();
  }
  get current() { return this.cur.name; }
  /** Let Biscuit pick little idles by himself (tail wags, head tilts, scratches). */
  setAuto(on) { this.auto = on ? { next: this.clock + 3 + Math.random() * 3, wagUntil: 0 } : null; }
  tick(dt) {
    this.clock += dt;
    let c = this.cur, fr = this._frames(c);
    let i = Math.floor(Math.max(0, this.clock - c.t0) * c.fps);
    if (c.part !== 'loop' && i >= fr.length) { this._next(); c = this.cur; fr = this._frames(c); i = 0; }
    if (this.auto && c.name === 'Idle' && this.clock > this.auto.next) {
      const pick = ['Tail wag', 'Head tilt', 'Scratch', 'Tail wag'][Math.floor(Math.random() * 4)];
      this.auto.next = this.clock + 4 + Math.random() * 4;
      if (pick === 'Tail wag') { this.queue = []; this._start('Tail wag', 'loop', 14); this.auto.wagUntil = this.clock + 1.8; } else this.play(pick);
      c = this.cur; fr = this._frames(c); i = 0;
    }
    if (this.auto && c.name === 'Tail wag' && this.loopName === 'Idle' && this.clock > this.auto.wagUntil) { this._start('Idle', 'loop', 10); c = this.cur; fr = this._frames(c); i = 0; }
    i = i % fr.length;
    const p = { ...fr[i] };
    if (p.blinkable) { if (this.clock > this.nextBlink) { this.blinkUntil = this.clock + 0.13; this.nextBlink = this.clock + 2 + Math.random() * 2.5; } if (this.clock < this.blinkUntil) p.eyes = 'blink'; }
    this.pose = p; this.frameI = i; this._fr = fr;
    this.parts = this.parts.filter(q => (q.t += dt) < SPR[q.type][2]);
  }
  /** Draw at (X0, Y0) on ctx with s screen pixels per dog pixel. tint(ctx) may recolour Biscuit for a scene's light. */
  draw(ctx, outfit, X0, Y0, s) {
    const c = this.cur, p = this.pose; if (!p) return;
    const o = build(p, this.prev, outfit);
    if (this.frameI !== c.lastI) {
      if (p.spawn && SPR[p.spawn]) { const [x, y] = p.spawn === 'heart' ? o.anchors.heart : o.anchors.zzz; this.parts.push({ type: p.spawn, x, y, t: 0, k: Math.random() * 6 }); }
      this.prev = this._fr[(this.frameI + this._fr.length - 1) % this._fr.length]; c.lastI = this.frameI;
    }
    const fur = outfit.fur;
    for (const cell of [...o.back, ...o.bodyB, ...o.bodyS, ...o.front, ...o.head, ...o.hat, ...o.props]) {
      ctx.fillStyle = colour(cell, fur); ctx.fillRect(X0 + cell.x * s, Y0 + cell.y * s, s, s);
    }
    for (const q of this.parts) {
      const [rows, col, life] = SPR[q.type], a = 1 - q.t / life;
      let gx = q.x, gy = q.y;
      if (q.type === 'heart') { gx += Math.sin(q.t * 5 + q.k) * 1.5; gy -= q.t * 7; } else { gx += q.t * 2.2; gy -= q.t * 4; }
      ctx.globalAlpha = a > 0.66 ? 1 : a > 0.33 ? 0.66 : 0.33; ctx.fillStyle = col;
      rows.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch === 'X') ctx.fillRect(X0 + (Math.round(gx) + rx - 2) * s, Y0 + (Math.round(gy) + ry - 4) * s, s, s); }));
      ctx.globalAlpha = 1;
    }
  }
}
/** A single still frame, for item previews and thumbnails. */
export function drawStill(ctx, outfit, X0, Y0, s, anim = 'Idle', frame = 0) {
  const a = ANIM[anim], fr = a.loop || a.once; const o = build(fr[frame % fr.length], null, outfit);
  for (const cell of [...o.back, ...o.bodyB, ...o.bodyS, ...o.front, ...o.head, ...o.hat, ...o.props]) { ctx.fillStyle = colour(cell, outfit.fur); ctx.fillRect(X0 + cell.x * s, Y0 + cell.y * s, s, s); }
}
