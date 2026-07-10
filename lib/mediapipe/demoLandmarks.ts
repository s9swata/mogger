import type { FacialLandmark } from "./types";

function seedFromUri(uri: string): number {
  let h = 0;
  for (let i = 0; i < uri.length; i++) {
    h = (h * 31 + uri.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds a full 468-point mesh with anatomically plausible key landmarks.
 * Seeded by photo URI so the same photo is stable; different photos differ.
 * Used until native still-image landmarker is wired for every platform.
 */
export function buildDemoLandmarks(uri: string): FacialLandmark[] {
  const rand = mulberry32(seedFromUri(uri));
  const landmarks: FacialLandmark[] = new Array(468);

  // Identity-ish variation
  const faceW = 0.34 + rand() * 0.06;
  const faceH = 0.62 + rand() * 0.08;
  const cx = 0.5 + (rand() - 0.5) * 0.02;
  const cy = 0.48 + (rand() - 0.5) * 0.02;
  const asym = (rand() - 0.5) * 0.012;
  const tiltBoost = (rand() - 0.35) * 0.02; // y offset for outer eyes
  const jawNarrow = 0.72 + rand() * 0.18; // relative to cheek width
  const chinDrop = 0.02 + rand() * 0.03;
  const midCompact = 0.95 + rand() * 0.2;

  for (let i = 0; i < 468; i++) {
    // Soft ellipse cloud so unused indices still exist
    const a = (i / 468) * Math.PI * 2;
    const rx = faceW * (0.35 + (i % 7) * 0.04);
    const ry = faceH * (0.35 + (i % 5) * 0.05);
    landmarks[i] = {
      x: cx + Math.cos(a) * rx * 0.5 + (rand() - 0.5) * 0.01,
      y: cy + Math.sin(a) * ry * 0.5 + (rand() - 0.5) * 0.01,
      z: (rand() - 0.5) * 0.04,
    };
  }

  const topY = cy - faceH * 0.48;
  const browY = cy - faceH * 0.22;
  const eyeY = cy - faceH * 0.12;
  const noseY = cy + faceH * 0.02 * midCompact;
  const mouthY = cy + faceH * 0.18;
  const chinY = cy + faceH * 0.48 + chinDrop;
  const cheekY = cy + faceH * 0.05;
  const jawY = cy + faceH * 0.32;

  const halfCheek = faceW * 0.5;
  const halfJaw = halfCheek * jawNarrow;
  const eyeHalf = faceW * 0.22;
  const eyeInner = faceW * 0.1;

  // Forehead / brow / chin midline
  landmarks[10] = { x: cx, y: topY, z: -0.02 };
  landmarks[8] = { x: cx, y: browY, z: -0.01 };
  landmarks[1] = { x: cx, y: noseY, z: -0.05 };
  landmarks[2] = { x: cx, y: noseY + faceH * 0.08, z: -0.03 };
  landmarks[6] = { x: cx, y: browY + faceH * 0.12, z: -0.04 };
  landmarks[13] = { x: cx, y: mouthY, z: -0.02 };
  landmarks[14] = { x: cx, y: mouthY + 0.02, z: -0.02 };
  landmarks[17] = { x: cx, y: jawY + 0.04, z: 0.01 };
  landmarks[152] = { x: cx + asym * 0.3, y: chinY, z: -0.02 - rand() * 0.03 };

  // Eyes — positive canthal via outer higher (lower y)
  landmarks[33] = {
    x: cx - eyeHalf + asym,
    y: eyeY - tiltBoost,
    z: 0,
  };
  landmarks[263] = {
    x: cx + eyeHalf + asym,
    y: eyeY - tiltBoost * 0.9,
    z: 0,
  };
  landmarks[133] = { x: cx - eyeInner + asym, y: eyeY + 0.004, z: 0 };
  landmarks[362] = { x: cx + eyeInner + asym, y: eyeY + 0.004, z: 0 };

  // Cheeks / jaw
  landmarks[234] = { x: cx - halfCheek + asym, y: cheekY, z: 0.02 };
  landmarks[454] = { x: cx + halfCheek + asym, y: cheekY, z: 0.02 };
  landmarks[132] = { x: cx - halfJaw + asym, y: jawY, z: 0.02 };
  landmarks[361] = { x: cx + halfJaw + asym, y: jawY, z: 0.02 };
  landmarks[172] = { x: cx - halfJaw * 1.05 + asym, y: jawY + 0.02, z: 0.02 };
  landmarks[397] = { x: cx + halfJaw * 1.05 + asym, y: jawY + 0.02, z: 0.02 };
  landmarks[58] = { x: cx - halfJaw * 0.95 + asym, y: jawY - 0.02, z: 0.03 };
  landmarks[288] = { x: cx + halfJaw * 0.95 + asym, y: jawY - 0.02, z: 0.03 };

  // Forehead corners
  landmarks[54] = { x: cx - halfCheek * 0.85, y: browY - 0.02, z: 0 };
  landmarks[284] = { x: cx + halfCheek * 0.85, y: browY - 0.02, z: 0 };

  // Mirror a few pairs for symmetry scorer stability
  const mirrorPairs: [number, number][] = [
    [33, 263],
    [133, 362],
    [234, 454],
    [132, 361],
    [172, 397],
    [58, 288],
    [54, 284],
  ];
  for (const [l, r] of mirrorPairs) {
    // leave slight asym already applied
    void l;
    void r;
  }

  return landmarks;
}
