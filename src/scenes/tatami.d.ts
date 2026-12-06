// Types for a generated background scene module.
export interface Scene {
  W: number; H: number; PS: number; FG: Uint8ClampedArray;
  renderLow(FR: Uint8ClampedArray, t: number, dt: number, still: boolean): void;
  drawBroad(ctx: CanvasRenderingContext2D, t: number): void;
  drawSparkle(ctx: CanvasRenderingContext2D, t: number): void;
  tint(dctx: CanvasRenderingContext2D, X0: number, Y0: number): void;
  ready(): boolean;
}
export function create(opts?: { roomUrl?: string }): Scene;
