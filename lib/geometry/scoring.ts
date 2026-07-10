import { clamp, round, scoreBand, scoreHigherBetter } from "./math";
import type { ProportionsResult } from "./proportions";

export type LooksmaxScores = {
  balance: number;
  jawSharpness: number;
  jawDefinition: number;
  eyeLift: number;
  cheekbones: number;
  upperThird: number;
  chin: number;
  harmony: number;
  /** Weighted composite 0–100 */
  overall: number;
};

/** Weights sum to 1.0 — looksmax-style multi-pillar composite */
export const MOG_WEIGHTS = {
  balance: 0.22,
  jawSharpness: 0.14,
  jawDefinition: 0.12,
  eyeLift: 0.12,
  cheekbones: 0.12,
  chin: 0.1,
  upperThird: 0.08,
  harmony: 0.1,
} as const;

/**
 * Ideal bands used for scoring (heuristic looksmax targets, not medical).
 * Units match ProportionsResult.
 */
export const IDEALS = {
  canthalTilt: { ideal: 5.5, soft: 2.5, hard: 12 },
  jawlineAngle: { ideal: 118, soft: 12, hard: 40 },
  gonialAngle: { ideal: 125, soft: 12, hard: 35 },
  midfaceRatio: { ideal: 1.05, soft: 0.2, hard: 0.55 },
  fwhr: { ideal: 1.9, soft: 0.2, hard: 0.55 },
  upperThird: { ideal: 0.32, soft: 0.04, hard: 0.12 },
  middleThird: { ideal: 0.33, soft: 0.04, hard: 0.12 },
  lowerThird: { ideal: 0.35, soft: 0.04, hard: 0.12 },
  cheekboneWidthRatio: { ideal: 1.12, soft: 0.08, hard: 0.25 },
  eyeSpacing: { ideal: 0.28, soft: 0.04, hard: 0.12 },
  jawWidthRatio: { ideal: 0.88, soft: 0.08, hard: 0.22 },
} as const;

function weightedOverall(s: Omit<LooksmaxScores, "overall">): number {
  const w = MOG_WEIGHTS;
  const raw =
    s.balance * w.balance +
    s.jawSharpness * w.jawSharpness +
    s.jawDefinition * w.jawDefinition +
    s.eyeLift * w.eyeLift +
    s.cheekbones * w.cheekbones +
    s.chin * w.chin +
    s.upperThird * w.upperThird +
    s.harmony * w.harmony;
  return clamp(Math.round(raw));
}

/**
 * Convert raw proportions + symmetry into looksmax sub-scores and composite.
 */
export function computeLooksmaxScores(
  symmetryOverall: number,
  p: ProportionsResult,
): LooksmaxScores {
  const balance = clamp(Math.round(symmetryOverall));

  // Tighter chin V + healthier gonial band → sharper jaw
  const jawFromV = scoreBand(
    p.jawlineAngle,
    IDEALS.jawlineAngle.ideal,
    IDEALS.jawlineAngle.soft,
    IDEALS.jawlineAngle.hard,
  );
  const jawFromGonial = scoreBand(
    p.gonialAngle,
    IDEALS.gonialAngle.ideal,
    IDEALS.gonialAngle.soft,
    IDEALS.gonialAngle.hard,
  );
  const jawSharpness = clamp(Math.round(jawFromV * 0.55 + jawFromGonial * 0.45));

  // Definition: wider bizygomatic vs soft round jaw, plus not overly wide jaw mass
  const flare = scoreBand(
    p.cheekboneWidthRatio,
    IDEALS.cheekboneWidthRatio.ideal,
    IDEALS.cheekboneWidthRatio.soft,
    IDEALS.cheekboneWidthRatio.hard,
  );
  const jawMass = scoreBand(
    p.jawWidthRatio,
    IDEALS.jawWidthRatio.ideal,
    IDEALS.jawWidthRatio.soft,
    IDEALS.jawWidthRatio.hard,
  );
  const jawDefinition = clamp(Math.round(flare * 0.45 + jawMass * 0.25 + jawFromV * 0.3));

  const eyeLift = scoreBand(
    p.canthalTilt,
    IDEALS.canthalTilt.ideal,
    IDEALS.canthalTilt.soft,
    IDEALS.canthalTilt.hard,
  );

  const cheeksFromMid = scoreBand(
    p.midfaceRatio,
    IDEALS.midfaceRatio.ideal,
    IDEALS.midfaceRatio.soft,
    IDEALS.midfaceRatio.hard,
  );
  const cheeksFromFwhr = scoreBand(
    p.fwhr,
    IDEALS.fwhr.ideal,
    IDEALS.fwhr.soft,
    IDEALS.fwhr.hard,
  );
  const cheekbones = clamp(
    Math.round(cheeksFromMid * 0.4 + cheeksFromFwhr * 0.35 + flare * 0.25),
  );

  const upperThird = scoreBand(
    p.upperThirdRatio,
    IDEALS.upperThird.ideal,
    IDEALS.upperThird.soft,
    IDEALS.upperThird.hard,
  );

  // Chin: projection when z available; otherwise lower-third balance
  const chinFromThird = scoreBand(
    p.lowerThirdRatio,
    IDEALS.lowerThird.ideal,
    IDEALS.lowerThird.soft,
    IDEALS.lowerThird.hard,
  );
  // chinProjection: higher positive often means more projected vs bridge in MP coords
  const chinFromDepth = scoreHigherBetter(p.chinProjection + 0.04, 0.02, 0.08);
  const chin = clamp(Math.round(chinFromThird * 0.55 + chinFromDepth * 0.45));

  // Harmony: how even the thirds are + eye spacing + fwhr
  const thirdSpread =
    Math.abs(p.upperThirdRatio - IDEALS.upperThird.ideal) +
    Math.abs(p.middleThirdRatio - IDEALS.middleThird.ideal) +
    Math.abs(p.lowerThirdRatio - IDEALS.lowerThird.ideal);
  const thirdsScore = clamp(Math.round(100 - thirdSpread * 280));
  const spacingScore = scoreBand(
    p.eyeSpacingRatio,
    IDEALS.eyeSpacing.ideal,
    IDEALS.eyeSpacing.soft,
    IDEALS.eyeSpacing.hard,
  );
  const harmony = clamp(
    Math.round(thirdsScore * 0.45 + spacingScore * 0.25 + cheeksFromFwhr * 0.3),
  );

  const partial = {
    balance,
    jawSharpness,
    jawDefinition,
    eyeLift,
    cheekbones,
    upperThird,
    chin,
    harmony,
  };

  return {
    ...partial,
    overall: weightedOverall(partial),
  };
}

export function scoresSummary(scores: LooksmaxScores): string {
  return [
    `mog=${scores.overall}`,
    `balance=${scores.balance}`,
    `jawSharp=${scores.jawSharpness}`,
    `jawDef=${scores.jawDefinition}`,
    `eyes=${scores.eyeLift}`,
    `cheeks=${scores.cheekbones}`,
    `chin=${scores.chin}`,
    `upper=${scores.upperThird}`,
    `harmony=${scores.harmony}`,
  ].join(" ");
}

export function weakestPillars(
  scores: LooksmaxScores,
  n = 3,
): { key: keyof LooksmaxScores; score: number }[] {
  const entries: { key: keyof LooksmaxScores; score: number }[] = [
    { key: "balance", score: scores.balance },
    { key: "jawSharpness", score: scores.jawSharpness },
    { key: "jawDefinition", score: scores.jawDefinition },
    { key: "eyeLift", score: scores.eyeLift },
    { key: "cheekbones", score: scores.cheekbones },
    { key: "chin", score: scores.chin },
    { key: "upperThird", score: scores.upperThird },
    { key: "harmony", score: scores.harmony },
  ];
  return entries.sort((a, b) => a.score - b.score).slice(0, n);
}

export { round };
