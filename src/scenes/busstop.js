// Background scene: busstop. Generated from the approved background page; drawn at 480x300 and scaled 3x.
/* eslint-disable */
// @ts-nocheck
export function create(opts = {}) {
// ---------- Cherry Blossom Bus Stop: a night street under the blossoms (480 x 300 art pixels, shown at 3x) ----------
const W = 480, H = 300, PS = 3;
// Shared seat line for every background: Biscuit's sprite is drawn at screen (500, 340) at 10 px per pixel,
// so his paws rest at art y 181-183. The seat's top surface must cover art x 160-330 at y 176-184.
const SEAT = { y0: 176, y1: 184, x0: 160, x1: 330 };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const bay = (x, y) => (B4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;
const newL = () => new Uint8ClampedArray(W * H * 4);
const cache = {}; const C = h => cache[h] || (cache[h] = hx(h));
function put(L, x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const k = (y * W + x) * 4, v = typeof c === 'string' ? C(c) : c; L[k] = v[0]; L[k + 1] = v[1]; L[k + 2] = v[2]; L[k + 3] = 255; }
function get(L, x, y) { const k = (y * W + x) * 4; return [L[k], L[k + 1], L[k + 2]]; }
function rect(L, x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(L, x, y, c); }
function ramp(stops, t, x, y) { const n = stops.length - 1, f = Math.max(0, Math.min(0.9999, t)) * n, i = Math.floor(f); return stops[(f - i) > bay(x, y) ? i + 1 : i]; }
function ell(L, cx, cy, rx, ry, fn) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (e <= 1) { const c = fn(x, y, e); if (c) put(L, x, y, c); } } }
function line(L, x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let d = 0; d < w; d++) put(L, x + d, y, c); } }
const R = mulberry32(5);

// ---------- far layer: sky, moon, skyline, elevated track ----------
const FAR = newL();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(FAR, x, y, ramp(['#15142F', '#1C1A3D', '#262250', '#352C64', '#4A3876', '#6A4682', '#8E5488', '#B0628A'], y / 175, x, y));
for (let i = 0; i < 70; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * 90); put(FAR, x, y, R() < 0.25 ? '#FFF4DC' : '#9C97CC'); }
const MOON = [342, 30];
ell(FAR, MOON[0], MOON[1], 18, 18, (x, y, e) => e > 0.4 && (1 - e) * 0.9 > bay(x, y) ? '#3E3474' : null);
ell(FAR, MOON[0], MOON[1], 11, 11, (x, y, e) => e > 0.8 ? '#F2E2C2' : ((x - MOON[0] + 3) ** 2 + (y - MOON[1] + 3) ** 2 < 6 || (x - MOON[0] - 4) ** 2 + (y - MOON[1] - 4) ** 2 < 3) ? '#EEDFC0' : '#FFF6E2');
// far towers with lit windows
{ let x = 112; while (x < 392) { const w = 10 + Math.floor(R() * 18), top = 92 + Math.floor(R() * 52), col = R() < 0.5 ? '#25224A' : '#2C2856';
  rect(FAR, x, top, x + w, 176, col); rect(FAR, x, top, x + w, top, '#3E3872');
  if (R() < 0.3) rect(FAR, x + Math.floor(w / 2), top - 6, x + Math.floor(w / 2), top - 1, '#3E3872');
  for (let wy = top + 3; wy < 170; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) { const r = R(); if (r < 0.28) put(FAR, wx, wy, r < 0.1 ? '#FFE3A3' : r < 0.18 ? '#9FB4E6' : '#F2B865'); }
  x += w + 1 + Math.floor(R() * 4); } }
// elevated railway
rect(FAR, 0, 151, W - 1, 154, '#1A1630'); rect(FAR, 0, 151, W - 1, 151, '#3A3260'); for (let x = 10; x < W; x += 36) rect(FAR, x, 155, x + 3, 176, '#1A1630');
for (let x = 0; x < W; x += 6) put(FAR, x, 150, '#2A2448');

// street level behind the shelter: a far row of little shops, the road, then a railing like the reference
rect(FAR, 0, 170, W - 1, 199, '#2A2246'); rect(FAR, 0, 170, W - 1, 170, '#3E3468');
{ const r = mulberry32(9); let x = 112; while (x < 372) { const w = 14 + Math.floor(r() * 16); const lit = r() < 0.7;
  rect(FAR, x, 180, x + w - 3, 197, lit ? (r() < 0.5 ? '#C98A5A' : '#B87A86') : '#3A3060'); if (lit) { rect(FAR, x, 180, x + w - 3, 182, '#F2C27A'); rect(FAR, x + 2, 187, x + w - 5, 188, '#E8A86E'); }
  rect(FAR, x - 1, 177, x + w - 2, 179, ['#7A3E5A', '#3E5A7A', '#6A5A3A'][Math.floor(r() * 3)]); x += w; } }
for (let y = 200; y < 214; y++) for (let x = 0; x < W; x++) { let c = ramp(['#1E1A34', '#241F3E', '#2A2446'], (y - 200) / 14, x, y); if ((x * 7 + y * 13) % 29 === 0) c = '#3A3460'; put(FAR, x, y, c); }
for (let x = 0; x < W; x += 22) rect(FAR, x, 206, x + 9, 206, '#6A6290');
for (let y = 214; y < 236; y++) for (let x = 0; x < W; x++) put(FAR, x, y, ramp(['#2C2444', '#342A4C', '#3C3050'], (y - 214) / 22, x, y));
rect(FAR, 0, 216, W - 1, 217, '#5A5280'); rect(FAR, 0, 216, W - 1, 216, '#8A82B0'); rect(FAR, 0, 225, W - 1, 225, '#4A4270'); for (let x = 4; x < W; x += 14) rect(FAR, x, 216, x + 1, 234, '#4A4270');

// ---------- near layer (transparent where the far layer shows) ----------
const NEAR = newL();
const PINK = ['#FFD9E8', '#F7AFCB', '#E084AE', '#B05A8E', '#6E3466'];
function blossom(L, cx, cy, rx, ry, seed, n) { const r = mulberry32(seed); for (let i = 0; i < n; i++) { const bx = cx + (r() - 0.5) * rx * 2, by = cy + (r() - 0.5) * ry * 2, br = 4 + r() * 8; ell(L, bx, by, br, br * 0.8, (x, y, e) => { if (e > 0.6 && r() < 0.45) return null; if ((x * 7 + y * 3) % 17 === 0 && e < 0.8) return PINK[0]; const lit = ((x - bx) * 0.35 + (by - y) * 0.9) / br - e * 0.4; return PINK[lit > 0.55 ? 0 : lit > 0.1 ? 1 : lit > -0.35 ? 2 : lit > -0.8 ? 3 : 4]; }); } }
// left building with a little shop and a glowing vending machine
rect(NEAR, 0, 62, 116, 236, '#2C2440'); rect(NEAR, 116, 62, 118, 236, '#1E182E'); rect(NEAR, 0, 62, 118, 64, '#463A62');
// every apartment window is a small record, so the app can switch any of them on or off
const WINDOWS = [];
const WIN_OFF = '#3A3256';
function winPx(w, x, y, on) {
  if (!on) return WIN_OFF;
  if (w.kind === 'L') return (y - w.y <= 4 && y > w.y && x > w.x && x < w.x + 14) ? '#FFD58E' : x === w.x + 7 ? '#B9844E' : '#F2B865';
  return (y - w.y <= 3 && y > w.y && x > w.x && x < w.x + 22) ? '#FFD69A' : (x >= w.x + 2 && x <= w.x + 6 && y >= w.y + 4) ? '#8E5468' : '#F0B26A';
}
function paintWin(L, w, on) { for (const [x, y] of w.px) put(L, x, y, winPx(w, x, y, on)); w.drawn = on; }
function addWin(kind, x, y, w, h, lit) { const o = { kind, x, y, px: [], lit, drawn: lit, ph: R() * 6.28, sp: 0.012 + R() * 0.02, active: R() < 0.3 }; for (let yy = y; yy <= y + h; yy++) for (let xx = x; xx <= x + w; xx++) o.px.push([xx, yy]); paintWin(NEAR, o, lit); WINDOWS.push(o); }
for (let fy = 74; fy < 160; fy += 20) for (let fx = 8; fx < 110; fx += 24) { addWin('L', fx, fy, 14, 11, R() < 0.55); rect(NEAR, fx - 1, fy + 12, fx + 15, fy + 13, '#463A62'); }
rect(NEAR, 0, 164, 116, 171, '#6E2E36'); for (let x = 0; x < 116; x += 8) rect(NEAR, x, 164, x + 3, 171, '#8E3E44'); rect(NEAR, 0, 172, 116, 173, '#3A1A22');
rect(NEAR, 4, 176, 72, 232, '#F0B26A'); rect(NEAR, 4, 176, 72, 180, '#FFD69A'); for (let sy = 190; sy < 232; sy += 12) rect(NEAR, 6, sy, 70, sy + 1, '#9A6A44');
for (let i = 0; i < 26; i++) { const x = 8 + Math.floor(R() * 60), y = 182 + Math.floor(R() * 3) * 12; rect(NEAR, x, y, x + 2, y + 6, ['#C9503A', '#5E8A5E', '#4B6A8A', '#E8D9B8'][Math.floor(R() * 4)]); }
rect(NEAR, 2, 174, 74, 175, '#3A2A2A'); rect(NEAR, 2, 176, 3, 234, '#3A2A2A'); rect(NEAR, 73, 176, 74, 234, '#3A2A2A'); rect(NEAR, 36, 176, 37, 234, '#3A2A2A');
rect(NEAR, 80, 166, 108, 236, '#C9D4E4'); rect(NEAR, 80, 166, 108, 167, '#E8EEF6'); rect(NEAR, 83, 170, 105, 200, '#EEF4FA');
for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 5; rx++) { const c = ['#C9503A', '#3A7AC4', '#E8B43A', '#5EAA6E', '#E87AA0'][(rx + ry) % 5]; rect(NEAR, 85 + rx * 4, 172 + ry * 7, 86 + rx * 4, 176 + ry * 7, c); put(NEAR, 85 + rx * 4, 177 + ry * 7, '#7A8A9E'); }
rect(NEAR, 84, 204, 104, 214, '#3A4252'); rect(NEAR, 90, 222, 102, 228, '#2A2F3A'); rect(NEAR, 106, 170, 107, 234, '#9AA6B8');
// right building: apartments with balconies, plants and a warm café window
rect(NEAR, 364, 50, 479, 236, '#2A2440'); rect(NEAR, 362, 50, 364, 236, '#1E182E'); rect(NEAR, 362, 48, 479, 50, '#463A62');
for (let fy = 60; fy < 160; fy += 24) { for (let fx = 372; fx < 474; fx += 34) addWin('R', fx, fy, 22, 14, R() < 0.6); rect(NEAR, 366, fy + 15, 479, fy + 16, '#5A4A72'); for (let bx = 368; bx < 479; bx += 3) rect(NEAR, bx, fy + 17, bx, fy + 21, '#463A62'); rect(NEAR, 366, fy + 22, 479, fy + 22, '#5A4A72'); }
for (const [x, y] of [[392, 75], [430, 99], [458, 123], [404, 147]]) { rect(NEAR, x, y + 2, x + 6, y + 5, '#A8603E'); ell(NEAR, x + 3, y, 5, 3, (px, py) => (px + py) % 3 ? '#4E7A4E' : '#7AAA6A'); }
rect(NEAR, 374, 180, 474, 232, '#E8A05E'); rect(NEAR, 374, 180, 474, 184, '#FFCF8A'); rect(NEAR, 372, 178, 476, 179, '#3A2A2A'); for (let x = 398; x < 474; x += 26) rect(NEAR, x, 180, x + 1, 232, '#3A2A2A');
rect(NEAR, 380, 206, 470, 208, '#7A4A32'); for (const x of [384, 410, 440]) { rect(NEAR, x, 199, x + 6, 205, '#F3E8D8'); put(NEAR, x + 3, 197, '#E9E2EE'); }
// big cherry tree on the right, in front of the building
line(NEAR, 430, 236, 426, 196, '#2A1820', 6); line(NEAR, 427, 205, 404, 182, '#2A1820', 3); line(NEAR, 428, 200, 458, 178, '#2A1820', 3);
blossom(NEAR, 430, 178, 46, 26, 31, 20);
// cherry branches hanging over the top-left
line(NEAR, 0, 8, 60, 22, '#2A1820', 4); line(NEAR, 56, 21, 120, 40, '#2A1820', 3); line(NEAR, 118, 40, 172, 64, '#2A1820', 2); line(NEAR, 80, 28, 96, 6, '#2A1820', 2);
blossom(NEAR, 40, 20, 46, 18, 11, 16); blossom(NEAR, 110, 42, 30, 12, 17, 10); blossom(NEAR, 164, 64, 16, 8, 23, 6);
// bus stop sign
rect(NEAR, 128, 118, 130, 236, '#3A3450'); rect(NEAR, 128, 118, 128, 236, '#5A5276');
ell(NEAR, 129, 110, 10, 10, (x, y, e) => e > 0.62 ? '#3A6ACB' : '#F4F1EA'); rect(NEAR, 124, 106, 134, 113, '#3A6ACB'); rect(NEAR, 125, 107, 133, 109, '#BFD4F4'); put(NEAR, 126, 114, '#2A2436'); put(NEAR, 132, 114, '#2A2436');
rect(NEAR, 121, 132, 137, 150, '#E8E4D8'); for (let y = 135; y < 148; y += 3) rect(NEAR, 123, y, 135, y, '#9A96A8');
// bus shelter: roof with a warm light strip, posts and tinted glass behind the bench
rect(NEAR, 142, 98, 350, 103, '#2A2436'); rect(NEAR, 142, 98, 350, 98, '#5A5276'); rect(NEAR, 146, 104, 346, 106, '#1E1A2C'); rect(NEAR, 160, 107, 332, 108, '#FFE0A6');
rect(NEAR, 148, 104, 151, 214, '#2A2436'); rect(NEAR, 341, 104, 344, 214, '#2A2436'); rect(NEAR, 148, 104, 148, 214, '#4A4466');
for (let y = 110; y <= 196; y++) for (let x = 152; x <= 340; x++) { const f = get(FAR, x, y), g = [150, 146, 200], k = 0.30 + (1 - (y - 110) / 86) * 0.10; put(NEAR, x, y, [f[0] * (1 - k) + g[0] * k, f[1] * (1 - k) + g[1] * k, f[2] * (1 - k) + g[2] * k].map(Math.round)); }
rect(NEAR, 152, 110, 340, 111, '#3A3450'); rect(NEAR, 152, 196, 340, 197, '#3A3450');
for (let i = 0; i < 30; i++) { put(NEAR, 166 + i, 114 + i, '#8A92BE'); put(NEAR, 171 + i, 114 + i, '#7A82AE'); }
// glowing poster lightbox on the right side panel (behind Biscuit's face)
rect(NEAR, 304, 114, 338, 176, '#3A3450'); rect(NEAR, 306, 116, 336, 174, '#FFF3DC');
ell(NEAR, 321, 136, 12, 9, (x, y) => (x + y) % 3 ? '#F7AFCB' : '#E084AE'); rect(NEAR, 320, 140, 322, 160, '#7A4A3A'); rect(NEAR, 310, 162, 332, 164, '#9AA6C8'); rect(NEAR, 312, 167, 328, 168, '#C9CEE0');
// bench: backrest slats behind Biscuit, then the seat (its top is the shared seat line)
for (const y of [150, 156]) { rect(NEAR, 160, y, 330, y + 3, '#9A6436'); rect(NEAR, 160, y, 330, y, '#C98A50'); rect(NEAR, 160, y + 3, 330, y + 3, '#6A4024'); }
rect(NEAR, 166, 160, 168, 176, '#2A2436'); rect(NEAR, 322, 160, 324, 176, '#2A2436');
for (const [y0, top] of [[SEAT.y0, '#D9A266'], [SEAT.y0 + 3, '#C98A50'], [SEAT.y0 + 6, '#B87A44']]) { rect(NEAR, SEAT.x0, y0, SEAT.x1, y0 + 2, '#A8703E'); rect(NEAR, SEAT.x0, y0, SEAT.x1, y0, top); }
for (let x = SEAT.x0; x <= SEAT.x1; x += 2) { put(NEAR, x, SEAT.y0 + 2, '#7A4A2A'); put(NEAR, x + 1, SEAT.y0 + 5, '#7A4A2A'); }
rect(NEAR, SEAT.x0 - 2, SEAT.y1 + 1, SEAT.x1 + 2, SEAT.y1 + 3, '#6A4024'); rect(NEAR, SEAT.x0 - 2, SEAT.y1 + 1, SEAT.x1 + 2, SEAT.y1 + 1, '#8A5A34');
for (const lx of [170, 318]) { rect(NEAR, lx, SEAT.y1 + 4, lx + 3, 214, '#2A2436'); rect(NEAR, lx - 2, 212, lx + 5, 214, '#2A2436'); }
ell(NEAR, 246, 182, 62, 2, () => '#8E5C34');
// street lamp on the right, outside the shelter
rect(NEAR, 356, 70, 358, 236, '#241E34'); rect(NEAR, 356, 70, 356, 236, '#4A4466'); rect(NEAR, 352, 230, 362, 236, '#241E34');
line(NEAR, 357, 70, 362, 64, '#241E34', 2); line(NEAR, 362, 64, 372, 64, '#241E34', 2);
rect(NEAR, 368, 66, 378, 68, '#3A3450'); rect(NEAR, 369, 69, 377, 70, '#FFE6B0');
const LAMP = [373, 70];
// pavement tiles with warm and cool reflections, then the curb and road
for (let y = 236; y < H; y++) for (let x = 0; x < W; x++) {
  const row = Math.floor((y - 236) / 8), grout = (y - 236) % 8 === 0 || (x + row * 9) % 18 === 0;
  const warm = Math.max(0, 1 - Math.hypot((x - 246) / 130, (y - 240) / 18)) * 0.6 + Math.max(0, 1 - Math.hypot((x - 372) / 50, (y - 240) / 22)) * 0.8 + Math.max(0, 1 - Math.hypot((x - 40) / 60, (y - 240) / 20)) * 0.7;
  const cool = Math.max(0, 1 - Math.hypot((x - 94) / 30, (y - 240) / 22));
  let c = ramp(['#221C32', '#2C243E', '#3A2E48', '#56404E', '#7A5A52'], 0.2 + warm * 0.75, x, y);
  if (cool > 0.35 && x % 3 === 0 && cool * 0.9 > bay(x, y)) c = '#4A5E88';
  if (grout) c = '#1A1526';
  if (y >= 282) c = y === 282 ? '#5A5070' : y < 286 ? '#3A3450' : ramp(['#1C1828', '#16131F'], (y - 286) / 14, x, y);
  put(NEAR, x, y, c);
}

// raised concrete boarding platform under the shelter (top at y 214), drawn after the pavement
const PLAT = { x0: 136, x1: 356, top: 214 };
function drawPlatform() {
  for (let y = PLAT.top; y <= 236; y++) for (let x = PLAT.x0; x <= PLAT.x1; x++) {
    let c;
    if (y <= PLAT.top + 5) { const lit = Math.max(0, 1 - Math.abs(x - 246) / 130); c = ramp(['#4A4262', '#5E5274', '#7A6878', '#9A8078'], lit * 0.85 + (y === PLAT.top ? 0.12 : 0), x, y); if ((x - PLAT.x0) % 20 === 0) c = '#3A3452'; }
    else if (y === PLAT.top + 6) c = '#C9B05A';                       // yellow safety edge
    else if (y === PLAT.top + 7) c = '#8A7840';
    else { c = ramp(['#3A3252', '#332C48', '#2A243C'], (y - PLAT.top - 8) / 14, x, y); if ((x - PLAT.x0) % 20 === 10 && y > PLAT.top + 9) c = '#2A2440'; }
    put(NEAR, x, y, c);
  }
  rect(NEAR, PLAT.x0, PLAT.top, PLAT.x0, 236, '#5E5274'); rect(NEAR, PLAT.x1, PLAT.top, PLAT.x1, 236, '#221C32');
  for (let x = PLAT.x0 + 2; x <= PLAT.x1 - 2; x++) if (x % 5 === 0) put(NEAR, x, PLAT.top + 6, '#E0C870');   // tactile dots
  // posts, bench feet and soft shadow on the platform top
  for (let x = 156; x <= 336; x++) if (bay(x, PLAT.top + 2) < 0.5) put(NEAR, x, PLAT.top + 2, '#3E3656');
  for (const [a, b] of [[148, 151], [341, 344], [168, 175], [316, 323]]) rect(NEAR, a, PLAT.top - 1, b, PLAT.top + 1, '#221C32');
  for (const [x, y] of [[180, 217], [214, 218], [270, 216], [301, 218], [330, 217]]) put(NEAR, x, y, '#F7AFCB');
}

// fallen petals on the pavement
for (let i = 0; i < 120; i++) { const x = Math.floor(R() * W), y = 238 + Math.floor(R() * 46); put(NEAR, x, y, R() < 0.5 ? '#F7AFCB' : '#E084AE'); }

drawPlatform();


// ---------- passers-by: small side-view pixel people on the pavement ----------
const PEOPLE = {
  student: { coat: '#6A82C4', coatD: '#4E6298', pants: '#3A3450', hair: '#2A1E1E', skin: '#E0B08E', bag: '#E08A4E' },
  walker:  { coat: '#B06A82', coatD: '#8A4E64', pants: '#3A3450', hair: '#7A4A30', skin: '#E8BA98', scarf: '#F2CE7E' }
};
function person(FR, x0, feet, dir, step, look, pose, can) {
  const P = PEOPLE[look], top = feet - 47;
  const px = (lx, ly, c) => { const X = dir > 0 ? x0 + lx * 2 : x0 + 16 - lx * 2, Y = top + ly * 2; put(FR, X, Y, c); put(FR, X + 1, Y, c); put(FR, X, Y + 1, c); put(FR, X + 1, Y + 1, c); };
  const back = pose === 'back' || pose === 'reach';
  // head and hair
  for (let y = 0; y <= 5; y++) for (let x = 2; x <= 6; x++) { if ((y === 0 || y === 5) && (x === 2 || x === 6)) continue; const hair = back || y <= 1 || x <= 3; px(x, y, hair ? P.hair : P.skin); }
  if (!back) px(6, 3, '#2A1E1E');
  px(4, 6, P.skin);
  // body
  for (let y = 7; y <= 15; y++) for (let x = 2; x <= 6; x++) px(x, y, x === 2 || y === 15 ? P.coatD : P.coat);
  if (P.scarf) { for (let x = 2; x <= 6; x++) px(x, 7, P.scarf); if (!back) px(1, 8, P.scarf); }
  if (P.bag) { if (back) { for (let y = 8; y <= 13; y++) for (let x = 2; x <= 6; x++) px(x, y, y === 8 ? '#E08A5E' : P.bag); } else for (let y = 8; y <= 13; y++) { px(0, y, P.bag); px(1, y, P.bag); } }
  // arm: swings while walking, reaches up to the buttons when using the machine
  if (pose === 'reach') { for (let y = 2; y <= 9; y++) px(7, y, y < 4 ? P.skin : P.coatD); }
  else if (!back) { const sw = step ? 1 : -1; px(4, 8, P.coatD); px(4, 9, P.coatD); px(4 + sw, 10, P.coatD); px(4 + sw, 11, P.coatD); px(4 + sw * 2, 12, can ? '#C9503A' : P.skin); }
  // legs: a two-frame stride
  const legs = pose ? [[3, 0], [5, 0]] : step ? [[2, -1], [5, 1]] : [[3, 0], [4, 0]];
  for (const [lx, lean] of legs) for (let y = 16; y <= 22; y++) { const o = y > 19 ? lean : 0; px(lx + o, y, P.pants); px(lx + o + 1, y, P.pants); }
  for (const [lx, lean] of legs) { px(lx + lean, 23, '#1A1622'); px(lx + lean + 1, 23, '#1A1622'); px(lx + lean + (dir > 0 ? 2 : -1), 23, '#1A1622'); }
}
// Every 50 s one person walks in from the left, buys a drink, and walks back out to the left.
// It is a flat side view, so everyone stands on the same ground line as the vending machine (y 236).
// A different person comes each time; most of the loop the street is empty.
PEOPLE.office = { coat: '#7A7E92', coatD: '#5A5E74', pants: '#2A2838', hair: '#1E1A1A', skin: '#C08A6A', scarf: '#9A4A52' };
PEOPLE.hoodie = { coat: '#5E9A7A', coatD: '#467A5E', pants: '#3A3450', hair: '#467A5E', skin: '#E0B08E' };
const VISITORS = ['student', 'walker', 'office', 'hoodie'];
const CYCLE = 50, SPEED = 16, MACHINE_X = 84, GROUND = 236, START = -20;
function drawPeople(FR, t) {
  const c = t % CYCLE, look = VISITORS[Math.floor(t / CYCLE) % VISITORS.length], step = Math.floor(t * 4) % 2 === 0;
  const walk = (MACHINE_X - START) / SPEED, stay = 5;
  if (c < walk) person(FR, Math.round(START + c * SPEED), GROUND, 1, step, look);
  else if (c < walk + stay) {
    const k = c - walk; person(FR, MACHINE_X, GROUND, 1, false, look, k < 2.2 ? 'reach' : 'back');
    if (k > 2.4 && k < 3.0) rect(FR, 101, 222, 106, 228, '#FFF1C8');      // the drink drops
  } else if (c < walk * 2 + stay) person(FR, Math.round(MACHINE_X - (c - walk - stay) * SPEED), GROUND, -1, step, look, null, true);
}

// ---------- animation ----------
const PET = []; for (let i = 0; i < 90; i++) PET.push(newPetal(true));
function newPetal(any) { const fromLeft = R() < 0.55; return { x: any ? R() * W : fromLeft ? R() * 170 : 380 + R() * 100, y: any ? R() * H : fromLeft ? R() * 60 : 150 + R() * 40, vx: (fromLeft ? 5 : -3) + R() * 6, vy: 6 + R() * 7, ph: R() * 6, c: C(PINK[Math.floor(R() * 3)]), big: R() < 0.3 }; }
const TWINK = []; { const r = mulberry32(4); for (let i = 0; i < 30; i++) { const x = 112 + Math.floor(r() * 280), y = 96 + Math.floor(r() * 74); const c = get(FAR, x, y); if (c[0] > 200) TWINK.push({ x, y, ph: r() * 30, c }); } }
function renderLow(FR, t, dt, still) {
  FR.set(FAR);
  for (const w of TWINK) if (Math.sin(t * 0.25 + w.ph) < -0.7) put(FR, w.x, w.y, '#2C2856');
  // a little train glides along the elevated track every 24 seconds
  const tp = (t % 24) / 24, tx = Math.round(560 - tp * 760);
  for (let x = tx; x < tx + 130; x++) { if (x < 0 || x >= W) continue; const car = (x - tx) % 44; if (car > 41) continue; rect(FR, x, 141, x, 149, '#3E3868'); put(FR, x, 141, '#6A62A0'); if (car % 6 > 1 && car < 39) { put(FR, x, 144, '#FFE3A3'); put(FR, x, 145, '#F2C27A'); } }
  for (const w of WINDOWS) { if (!w.active) continue; const on = Math.sin(t * w.sp + w.ph) > (w.lit ? -0.8 : 0.75); if (on !== w.drawn) paintWin(NEAR, w, on); }
  for (let k = 0; k < W * H * 4; k += 4) if (NEAR[k + 3]) { FR[k] = NEAR[k]; FR[k + 1] = NEAR[k + 1]; FR[k + 2] = NEAR[k + 2]; }
  drawPeople(FR, t);
  for (const p of PET) { if (!still) { p.x += (p.vx + Math.sin(t * 1.6 + p.ph) * 5) * dt; p.y += (p.vy + Math.cos(t * 2.2 + p.ph) * 2) * dt; if (p.y > 290 || p.x > W + 2 || p.x < -2) Object.assign(p, newPetal(false)); } put(FR, p.x, p.y, p.c); if (p.big && Math.sin(t * 6 + p.ph) > 0) put(FR, p.x + 1, p.y, p.c); }
}

// ---------- light (full resolution) ----------
function glow(ctx, x, y, r, col, a, sy = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(1, sy); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.4, `rgba(${col},${a * 0.35})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); }
function drawBroad(ctx, t) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const fl = 1 + Math.sin(t * 6.3) * 0.02 + Math.sin(t * 1.7) * 0.03;
  glow(ctx, MOON[0] * PS, MOON[1] * PS, 260, '190,180,255', 0.16);
  glow(ctx, 246 * PS, 112 * PS, 420, '255,196,120', 0.30 * fl, 0.75);
  const sh = ctx.createLinearGradient(0, 108 * PS, 0, 220 * PS); sh.addColorStop(0, 'rgba(255,214,150,0.22)'); sh.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(160 * PS, 108 * PS); ctx.lineTo(332 * PS, 108 * PS); ctx.lineTo(350 * PS, 220 * PS); ctx.lineTo(142 * PS, 220 * PS); ctx.closePath(); ctx.fill();
  glow(ctx, LAMP[0] * PS, LAMP[1] * PS, 220, '255,190,110', 0.34 * fl);
  const cone = ctx.createLinearGradient(0, 110 * PS, 0, 250 * PS); cone.addColorStop(0, 'rgba(255,205,140,0.20)'); cone.addColorStop(1, 'rgba(255,205,140,0)'); ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(368 * PS, 70 * PS); ctx.lineTo(378 * PS, 70 * PS); ctx.lineTo(420 * PS, 248 * PS); ctx.lineTo(326 * PS, 248 * PS); ctx.closePath(); ctx.fill();
  glow(ctx, 94 * PS, 196 * PS, 150, '200,225,255', 0.30 + 0.04 * Math.sin(t * 2));
  glow(ctx, 38 * PS, 204 * PS, 220, '255,180,100', 0.28);
  glow(ctx, 424 * PS, 206 * PS, 260, '255,180,100', 0.26);
  glow(ctx, 321 * PS, 145 * PS, 150, '255,236,200', 0.26);
  glow(ctx, 129 * PS, 141 * PS, 60, '255,245,225', 0.2);
  ctx.restore();
}
function drawSparkle(ctx, t) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 14; i++) { const x = (40 + i * 33 + Math.sin(t * 0.3 + i) * 10) * PS, y = (70 + (i * 37) % 120) * PS; glow(ctx, x, y, 10, '255,215,235', 0.25 + 0.2 * Math.sin(t * 1.3 + i * 2)); }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const v = ctx.createRadialGradient(720, 430, 320, 720, 430, 920); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(110,90,140,1)'); ctx.fillStyle = v; ctx.fillRect(0, 0, 1440, 900); ctx.restore();
}

// front layer: a few petals resting on the bench edge, drawn over Biscuit's paws
const FG = newL();
for (const [x,y] of [[176,185],[203,186],[262,185],[288,186],[311,185]]) put(FG, x, y, '#F7AFCB');


  return { W, H, PS, renderLow, drawBroad, drawSparkle, FG,
    ready: () => (typeof roomReady === 'undefined' ? true : roomReady),
    tint(dctx, X0, Y0) { 
  dctx.fillStyle = 'rgba(40,26,70,0.16)'; dctx.fillRect(0, 0, 1440, 900);
  const warm = dctx.createLinearGradient(0, Y0, 0, Y0 + 200); warm.addColorStop(0, 'rgba(255,190,110,0.30)'); warm.addColorStop(1, 'rgba(255,190,110,0)'); dctx.fillStyle = warm; dctx.fillRect(0, 0, 1440, 900);
  const cool = dctx.createLinearGradient(X0 + 420, 0, X0, 0); cool.addColorStop(0, 'rgba(255,215,235,0.10)'); cool.addColorStop(1, 'rgba(255,215,235,0)'); dctx.fillStyle = cool; dctx.fillRect(0, 0, 1440, 900);
   } };
}
