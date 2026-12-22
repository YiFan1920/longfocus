// "Save a picture for Stories": a tall 1080 x 1920 picture of Biscuit wearing the gift, drawn right in the browser.
import { drawStill } from '../engine/biscuit.js';
import type { Item } from '../engine/items';
import type { Outfit } from '../components/pixel';

export async function savePicture(item: Item, outfit: Outfit, from: string, minutes: number) {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  await Promise.all(['400 130px "Instrument Serif"', '600 44px Inter', '400 44px "Special Elite"'].map(f => document.fonts.load(f))).catch(() => {});
  const sky = g.createRadialGradient(W / 2, 900, 60, W / 2, 900, 1150);
  sky.addColorStop(0, '#6E9F95'); sky.addColorStop(.5, '#2E5E5D'); sky.addColorStop(1, '#163840');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const hill = (y: number, col: string, bend: number) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y - bend, W * .7, y + bend * .5, W, y - bend * .4); g.lineTo(W, H); g.lineTo(0, H); g.fill(); };
  hill(1180, '#DCEBEE', 90); hill(1330, '#FFFFFF', 60);
  g.fillStyle = '#FFFFFF';
  for (let i = 0; i < 150; i++) {
    const s = 6 + Math.floor(Math.random() * 11), x = Math.random() * W, y = Math.random() * 1250;
    if (y > 210 && y < 630 && x > 130 && x < W - 130) continue;   // keep the words clear
    g.globalAlpha = .35 + Math.random() * .55; g.fillRect(x, y, s, s);
  }
  g.globalAlpha = 1;
  g.textAlign = 'center';
  /** Centre a line of text, shrinking it if a long name would run off the picture. */
  const line = (t: string, y: number, size: number, font: string, col: string, weight = 400) => {
    let s = size; do { g.font = `${weight} ${s}px ${font}`; s -= 4; } while (g.measureText(t).width > W - 140 && s > 24);
    g.fillStyle = col; g.fillText(t, W / 2, y);
  };
  line(`${from} studied`, 330, 118, '"Instrument Serif"', '#FFFDF7');
  line(`${minutes} minutes`, 460, 150, '"Instrument Serif"', '#F6D06A');
  line('to get me this', 580, 118, '"Instrument Serif"', '#FFFDF7');
  drawStill(g, outfit, W / 2 - 21 * 21, 800, 21, 'Tail wag', 4);
  line(item.name, 1520, 92, '"Instrument Serif"', '#1F1C19');
  line('from a Christmas Blind Box', 1585, 38, 'Inter', '#6B645C');
  line('Study to gift one: longfocus.vercel.app', 1740, 38, 'Inter', '#1F6048', 600);
  const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (!blob) return;
  const file = new File([blob], 'my-christmas-gift.png', { type: 'image/png' });
  // Phones: the share menu (Instagram, WhatsApp, Save image). Laptops: a normal download.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
