import type { FacialLandmark } from "../mediapipe/types";
import { computeSymmetry } from "./symmetry";
import { classifyFaceShape } from "./faceShape";
import { computeProportions, type ProportionsResult } from "./proportions";
import {
  computeLooksmaxScores,
  type LooksmaxScores,
  weakestPillars,
} from "./scoring";

export type FaceMetrics = {
  symmetry: {
    overall: number;
    leftRightDeviation: number;
  };
  faceShape: {
    shape: string;
    confidence: number;
  };
  proportions: ProportionsResult;
  /** Looksmax-style 0–100 pillars + weighted overall */
  scores: LooksmaxScores;
};

export function analyzeFace(landmarks: FacialLandmark[]): FaceMetrics {
  const symmetry = computeSymmetry(landmarks);
  const faceShape = classifyFaceShape(landmarks);
  const proportions = computeProportions(landmarks);
  const scores = computeLooksmaxScores(symmetry.overall, proportions);

  return {
    symmetry,
    faceShape,
    proportions,
    scores,
  };
}

export type { ProportionsResult, LooksmaxScores };
export { computeLooksmaxScores, weakestPillars };
export { toDisplayScores } from "./displayScores";
