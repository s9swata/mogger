import type { FacialLandmark } from "../mediapipe/types";

export function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

export function round(n: number, digits = 3): number {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

export function distance(a: FacialLandmark, b: FacialLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function distance2d(a: FacialLandmark, b: FacialLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Interior angle at b (degrees) for triangle a-b-c */
export function angleDeg(
  a: FacialLandmark,
  b: FacialLandmark,
  c: FacialLandmark,
): number {
  const ab = distance2d(a, b);
  const bc = distance2d(b, c);
  const ac = distance2d(a, c);
  if (ab === 0 || bc === 0) return 0;
  const cosAngle = (ab * ab + bc * bc - ac * ac) / (2 * ab * bc);
  return Math.acos(Math.max(-1, Math.min(1, cosAngle))) * (180 / Math.PI);
}

/**
 * Canthal tilt in degrees: positive when lateral canthus sits higher than medial
 * (hunter-eye / positive tilt). Image coords have y down, so we flip dy.
 */
export function canthalTiltDeg(
  medial: FacialLandmark,
  lateral: FacialLandmark,
): number {
  const dx = lateral.x - medial.x;
  const dy = medial.y - lateral.y;
  return Math.atan2(dy, Math.abs(dx) || 1e-6) * (180 / Math.PI);
}

/**
 * Score a measured value against an ideal band.
 * Inside [ideal - soft, ideal + soft] → ~100.
 * Falls off linearly to 0 at ideal ± hard.
 */
export function scoreBand(
  value: number,
  ideal: number,
  soft: number,
  hard: number,
): number {
  const delta = Math.abs(value - ideal);
  if (delta <= soft) {
    return clamp(100 - (delta / Math.max(soft, 1e-6)) * 8);
  }
  const span = Math.max(hard - soft, 1e-6);
  return clamp(Math.round(92 - ((delta - soft) / span) * 92));
}

/** Prefer higher values (capped). */
export function scoreHigherBetter(
  value: number,
  good: number,
  great: number,
): number {
  if (value >= great) return 100;
  if (value <= good) {
    return clamp(Math.round((value / Math.max(good, 1e-6)) * 55));
  }
  const t = (value - good) / Math.max(great - good, 1e-6);
  return clamp(Math.round(55 + t * 45));
}

/** Prefer lower values (e.g. softness proxies). */
export function scoreLowerBetter(
  value: number,
  good: number,
  bad: number,
): number {
  if (value <= good) return 100;
  if (value >= bad) return 0;
  const t = (value - good) / Math.max(bad - good, 1e-6);
  return clamp(Math.round(100 - t * 100));
}
