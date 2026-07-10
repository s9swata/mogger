import { FacialLandmark } from "../mediapipe/types";
import { distance2d } from "./math";

type FaceShapeResult = {
  shape: string;
  confidence: number;
};

function distance(a: FacialLandmark, b: FacialLandmark): number {
  return distance2d(a, b);
}

export function classifyFaceShape(landmarks: FacialLandmark[]): FaceShapeResult {
  const foreheadLeft = landmarks[54];
  const foreheadRight = landmarks[284];
  const jawLeft = landmarks[132];
  const jawRight = landmarks[361];
  const chin = landmarks[152];
  const topForehead = landmarks[10];
  const jawCenter = landmarks[17];

  const faceWidth = distance(foreheadLeft, foreheadRight);
  const faceHeight = distance(topForehead, chin);
  const jawWidth = distance(jawLeft, jawRight);
  const jawToChin = distance(jawCenter, chin);

  const widthHeightRatio = faceWidth / faceHeight;
  const jawFaceRatio = jawWidth / faceWidth;
  const jawLengthRatio = jawToChin / faceHeight;

  let shape: string;
  let confidence: number;

  if (widthHeightRatio > 0.95) {
    if (jawFaceRatio < 0.8) {
      shape = "heart";
      confidence = 0.5 + (1 - jawFaceRatio) * 2;
    } else if (jawLengthRatio > 0.35) {
      shape = "square";
      confidence = 0.5 + (jawFaceRatio - 0.8) * 2 + (jawLengthRatio - 0.35) * 3;
    } else {
      shape = "round";
      confidence = 0.5 + (1 - jawLengthRatio) * 2;
    }
  } else if (widthHeightRatio > 0.8) {
    shape = "oval";
    confidence = 0.6 + (0.95 - widthHeightRatio) * 3;
  } else if (widthHeightRatio > 0.7) {
    shape = "oblong";
    confidence = 0.5 + (0.8 - widthHeightRatio) * 4;
  } else {
    shape = "diamond";
    confidence = 0.5;
  }

  return {
    shape,
    confidence: Math.round(Math.min(confidence, 1) * 100) / 100,
  };
}
