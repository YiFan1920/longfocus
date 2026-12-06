// Types for the plain-JS Biscuit engine.
export const ANIMS: Record<string, unknown>;
export class Biscuit {
  constructor(start?: string);
  play(name: string): void;
  setAuto(on: boolean): void;
  tick(dt: number): void;
  draw(ctx: CanvasRenderingContext2D, outfit: unknown, X0: number, Y0: number, s: number): void;
  readonly current: string;
}
export function drawStill(ctx: CanvasRenderingContext2D, outfit: unknown, X0: number, Y0: number, s: number, anim?: string, frame?: number): void;
