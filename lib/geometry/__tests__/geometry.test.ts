import { analyzeFace } from "../index";
import { computeLooksmaxScores } from "../scoring";
import { computeProportions } from "../proportions";
import { buildDemoLandmarks } from "../../mediapipe/demoLandmarks";
import type { FacialLandmark } from "../../mediapipe/types";

const MOCK_LANDMARKS: FacialLandmark[] = buildDemoLandmarks(
  "test://symmetric-face",
);

describe("analyzeFace", () => {
  it("returns expected metric structure including scores", () => {
    const result = analyzeFace(MOCK_LANDMARKS);

    expect(result).toHaveProperty("symmetry");
    expect(result.symmetry).toHaveProperty("overall");
    expect(result.symmetry).toHaveProperty("leftRightDeviation");

    expect(result).toHaveProperty("faceShape");
    expect(result.faceShape).toHaveProperty("shape");
    expect(result.faceShape).toHaveProperty("confidence");

    expect(result).toHaveProperty("proportions");
    expect(result.proportions).toHaveProperty("jawlineAngle");
    expect(result.proportions).toHaveProperty("canthalTilt");
    expect(result.proportions).toHaveProperty("midfaceRatio");
    expect(result.proportions).toHaveProperty("fwhr");
    expect(result.proportions).toHaveProperty("gonialAngle");
    expect(result.proportions).toHaveProperty("upperThirdRatio");

    expect(result).toHaveProperty("scores");
    expect(result.scores).toHaveProperty("overall");
    expect(result.scores).toHaveProperty("balance");
    expect(result.scores).toHaveProperty("jawSharpness");
    expect(result.scores).toHaveProperty("eyeLift");
    expect(result.scores).toHaveProperty("harmony");
  });

  it("returns symmetry and overall scores between 0 and 100", () => {
    const result = analyzeFace(MOCK_LANDMARKS);
    expect(result.symmetry.overall).toBeGreaterThanOrEqual(0);
    expect(result.symmetry.overall).toBeLessThanOrEqual(100);
    expect(result.scores.overall).toBeGreaterThanOrEqual(0);
    expect(result.scores.overall).toBeLessThanOrEqual(100);
  });

  it("returns a valid face shape string", () => {
    const result = analyzeFace(MOCK_LANDMARKS);
    const validShapes = ["oval", "round", "square", "heart", "oblong", "diamond"];
    expect(validShapes).toContain(result.faceShape.shape);
  });

  it("returns confidence between 0 and 1", () => {
    const result = analyzeFace(MOCK_LANDMARKS);
    expect(result.faceShape.confidence).toBeGreaterThanOrEqual(0);
    expect(result.faceShape.confidence).toBeLessThanOrEqual(1);
  });

  it("produces stable scores for the same seed uri", () => {
    const a = analyzeFace(buildDemoLandmarks("file://photo-a.jpg"));
    const b = analyzeFace(buildDemoLandmarks("file://photo-a.jpg"));
    expect(a.scores.overall).toBe(b.scores.overall);
    expect(a.proportions.canthalTilt).toBe(b.proportions.canthalTilt);
  });

  it("can differ across different seed uris", () => {
    const a = analyzeFace(buildDemoLandmarks("file://photo-a.jpg"));
    const b = analyzeFace(buildDemoLandmarks("file://photo-b-very-different.jpg"));
    // Not guaranteed different every seed, but highly likely with mulberry noise
    const same =
      a.scores.overall === b.scores.overall &&
      a.proportions.jawlineAngle === b.proportions.jawlineAngle;
    expect(same).toBe(false);
  });
});

describe("computeLooksmaxScores", () => {
  it("weights overall from pillars", () => {
    const p = computeProportions(MOCK_LANDMARKS);
    const scores = computeLooksmaxScores(80, p);
    expect(scores.balance).toBe(80);
    expect(scores.overall).toBeGreaterThanOrEqual(0);
    expect(scores.overall).toBeLessThanOrEqual(100);
  });
});
