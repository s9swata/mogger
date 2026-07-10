import { FacialLandmark } from "../mediapipe/types";

const MIDLINE_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getMidlineX(landmarks: FacialLandmark[]): number {
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  return (leftEye.x + rightEye.x) / 2;
}

function isMidlineIndex(i: number): boolean {
  return MIDLINE_INDICES.includes(i);
}

function mirrorIndex(i: number): number | null {
  const pairs: Record<number, number> = {
    33: 263, 263: 33,
    7: 7,
    61: 291, 291: 61,
    39: 269, 269: 39,
    133: 362, 362: 133,
    46: 276, 276: 46,
    52: 282, 282: 52,
    55: 285, 285: 55,
    66: 296, 296: 66,
    105: 334, 334: 105,
    107: 336, 336: 107,
    69: 299, 299: 69,
    70: 300, 300: 70,
    71: 301, 301: 71,
    72: 302, 302: 72,
    73: 303, 303: 73,
    74: 304, 304: 74,
    75: 305, 305: 75,
    76: 306, 306: 76,
    137: 370, 370: 137,
    143: 372, 372: 143,
    156: 383, 383: 156,
    157: 384, 384: 157,
    158: 385, 385: 158,
    159: 386, 386: 159,
    160: 387, 387: 160,
    161: 388, 388: 161,
    186: 412, 412: 186,
    210: 432, 432: 210,
    211: 433, 433: 211,
    212: 434, 434: 212,
    213: 435, 435: 213,
    214: 436, 436: 214,
    215: 437, 437: 215,
    216: 438, 438: 216,
    217: 439, 439: 217,
    218: 440, 440: 218,
    219: 441, 441: 219,
    220: 442, 442: 220,
    221: 443, 443: 221,
    222: 444, 444: 222,
    223: 445, 445: 223,
    224: 446, 446: 224,
    225: 447, 447: 225,
    226: 448, 448: 226,
    227: 449, 449: 227,
    228: 450, 450: 228,
    229: 451, 451: 229,
    230: 452, 452: 230,
    231: 453, 453: 231,
    232: 454, 454: 232,
    233: 455, 455: 233,
    234: 456, 456: 234,
    235: 457, 457: 235,
    236: 458, 458: 236,
    237: 459, 459: 237,
    238: 460, 460: 238,
    239: 461, 461: 239,
    240: 462, 462: 240,
    241: 463, 463: 241,
    242: 464, 464: 242,
    243: 465, 465: 243,
    244: 466, 466: 244,
    245: 467, 467: 245,
    246: 468, 468: 246,
  };
  return pairs[i] ?? null;
}

export function computeSymmetry(
  landmarks: FacialLandmark[],
): { overall: number; leftRightDeviation: number } {
  const midlineX = getMidlineX(landmarks);
  let totalDeviation = 0;
  let pairCount = 0;

  for (let i = 0; i < landmarks.length; i++) {
    if (isMidlineIndex(i)) continue;
    const mirror = mirrorIndex(i);
    if (mirror === null || mirror >= landmarks.length) continue;

    const left = landmarks[i];
    const right = landmarks[mirror];

    const mirroredLeftX = midlineX - (left.x - midlineX);

    const deviation = Math.abs(mirroredLeftX - right.x) + Math.abs(left.y - right.y);
    totalDeviation += deviation;
    pairCount++;
  }

  const avgDeviation = pairCount > 0 ? totalDeviation / pairCount : 1;
  const overall = Math.max(0, 100 - avgDeviation * 100);

  return {
    overall: Math.round(overall * 100) / 100,
    leftRightDeviation: Math.round(avgDeviation * 1000) / 1000,
  };
}
