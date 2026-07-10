import type { FacialLandmark } from "../mediapipe/types";
import {
  angleDeg,
  canthalTiltDeg,
  distance2d,
  round,
} from "./math";

export type ProportionsResult = {
  /** Chin angle (°) — tighter V often reads sharper */
  jawlineAngle: number;
  /** Average positive canthal tilt (°) */
  canthalTilt: number;
  /** Compactness-style midface proxy */
  midfaceRatio: number;
  /** Upper third share of face height */
  foreheadToFaceRatio: number;
  /** Facial width-to-height (bizygomatic / midface height) */
  fwhr: number;
  /** Intercanthal / bizygomatic */
  eyeSpacingRatio: number;
  /** Lower third of face */
  lowerThirdRatio: number;
  /** Middle third of face */
  middleThirdRatio: number;
  /** Upper third of face */
  upperThirdRatio: number;
  /** Cheekbone width vs jaw width (>1 → more midface flare) */
  cheekboneWidthRatio: number;
  /** Chin forwardness proxy using z-depth when available */
  chinProjection: number;
  /** Jaw width / face width */
  jawWidthRatio: number;
  /** Approximate gonial sharpness via jaw corner angle */
  gonialAngle: number;
};

function safe(landmarks: FacialLandmark[], i: number): FacialLandmark {
  return landmarks[i] ?? { x: 0.5, y: 0.5, z: 0 };
}

export function computeProportions(
  landmarks: FacialLandmark[],
): ProportionsResult {
  const jawLeft = safe(landmarks, 172);
  const jawRight = safe(landmarks, 397);
  const jawLeftAlt = safe(landmarks, 132);
  const jawRightAlt = safe(landmarks, 361);
  const chin = safe(landmarks, 152);
  const innerEyeLeft = safe(landmarks, 133);
  const innerEyeRight = safe(landmarks, 362);
  const outerEyeLeft = safe(landmarks, 33);
  const outerEyeRight = safe(landmarks, 263);
  const topForehead = safe(landmarks, 10);
  const browCenter = safe(landmarks, 8);
  const noseBridge = safe(landmarks, 6);
  const subnasale = safe(landmarks, 2);
  const mouthTop = safe(landmarks, 13);
  const leftCheek = safe(landmarks, 234);
  const rightCheek = safe(landmarks, 454);
  const leftGonion = safe(landmarks, 58);
  const rightGonion = safe(landmarks, 288);

  const faceHeight = Math.max(distance2d(topForehead, chin), 1e-6);
  const bizygomatic = Math.max(distance2d(leftCheek, rightCheek), 1e-6);
  const jawWidth = Math.max(
    distance2d(jawLeftAlt, jawRightAlt),
    distance2d(jawLeft, jawRight),
    1e-6,
  );

  // Jaw V angle at chin
  const jawlineAngle = angleDeg(jawLeftAlt, chin, jawRightAlt);

  // True canthal tilt (avg L/R)
  const leftTilt = canthalTiltDeg(innerEyeLeft, outerEyeLeft);
  const rightTilt = canthalTiltDeg(innerEyeRight, outerEyeRight);
  const canthalTilt = (leftTilt + rightTilt) / 2;

  // Midface compactness: nose length relative to eye span
  const eyeSpan = Math.max(distance2d(innerEyeLeft, innerEyeRight), 1e-6);
  const midfaceLength = distance2d(browCenter, mouthTop);
  const midfaceRatio = midfaceLength / eyeSpan;

  // Facial thirds (hairline→brow, brow→subnasale, subnasale→chin)
  const upperH = distance2d(topForehead, browCenter);
  const middleH = distance2d(browCenter, subnasale);
  const lowerH = distance2d(subnasale, chin);
  const upperThirdRatio = upperH / faceHeight;
  const middleThirdRatio = middleH / faceHeight;
  const lowerThirdRatio = lowerH / faceHeight;
  const foreheadToFaceRatio = upperThirdRatio;

  // FWHR-ish: width / upper-mid face height
  const upperFaceH = Math.max(distance2d(browCenter, subnasale), 1e-6);
  const fwhr = bizygomatic / upperFaceH;

  const eyeSpacingRatio = eyeSpan / bizygomatic;
  const cheekboneWidthRatio = bizygomatic / jawWidth;
  const jawWidthRatio = jawWidth / bizygomatic;

  // Chin projection: more negative z (toward camera in MediaPipe) → more projected
  const chinZ = chin.z ?? 0;
  const noseZ = noseBridge.z ?? 0;
  const chinProjection = round(noseZ - chinZ, 4);

  // Gonial approximation: angle at jaw corner between ear-side, gonion, chin
  const leftGonial = angleDeg(leftCheek, leftGonion, chin);
  const rightGonial = angleDeg(rightCheek, rightGonion, chin);
  const gonialAngle = (leftGonial + rightGonial) / 2;

  return {
    jawlineAngle: round(jawlineAngle, 2),
    canthalTilt: round(canthalTilt, 2),
    midfaceRatio: round(midfaceRatio, 3),
    foreheadToFaceRatio: round(foreheadToFaceRatio, 3),
    fwhr: round(fwhr, 3),
    eyeSpacingRatio: round(eyeSpacingRatio, 3),
    lowerThirdRatio: round(lowerThirdRatio, 3),
    middleThirdRatio: round(middleThirdRatio, 3),
    upperThirdRatio: round(upperThirdRatio, 3),
    cheekboneWidthRatio: round(cheekboneWidthRatio, 3),
    chinProjection: round(chinProjection, 4),
    jawWidthRatio: round(jawWidthRatio, 3),
    gonialAngle: round(gonialAngle, 2),
  };
}
