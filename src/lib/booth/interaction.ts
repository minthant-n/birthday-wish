export const BOOTH_AUTO_PULL = 0.34;
export const BOOTH_PULL_TO = 0.68;

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function dragPull(start: number, deltaY: number, stripHeight: number) {
  if (stripHeight <= 0) return clamp(start);
  return clamp(start + deltaY / stripHeight);
}

export function releasePull(
  progress: number,
  movedPx: number,
  reducedMotion: boolean,
) {
  if (reducedMotion || movedPx < 8) return 1;
  return progress >= BOOTH_PULL_TO ? 1 : BOOTH_AUTO_PULL;
}
