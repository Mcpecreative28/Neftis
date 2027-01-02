export const IMMERSIVE_TOP_RESET = 24;
export const IMMERSIVE_START_AT = 72;
export const IMMERSIVE_DOWN_DELTA = 10;
export const IMMERSIVE_UP_DELTA = 8;

/** Decide whether a mobile scroll should reveal or hide the workspace app bar. */
export function resolveImmersive(active: boolean, y: number, previousY: number): boolean {
  if (!Number.isFinite(y) || !Number.isFinite(previousY)) return active;
  if (y <= IMMERSIVE_TOP_RESET) return false;
  const delta = y - previousY;
  if (delta >= IMMERSIVE_DOWN_DELTA && y > IMMERSIVE_START_AT) return true;
  if (delta <= -IMMERSIVE_UP_DELTA) return false;
  return active;
}
