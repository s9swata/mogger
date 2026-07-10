import type { FaceMetrics } from "./index";
import { weakestPillars } from "./scoring";

export type ScoreCard = {
  id: string;
  label: string;
  /** Short vibe line under the label */
  hint: string;
  /** 0–100 style score, or null for text-only cards */
  score: number | null;
  /** Text value when score is not numeric (e.g. face shape) */
  valueLabel?: string;
};

/**
 * Map internal looksmax scores into existing UI cards (layout/labels unchanged).
 */
export function toDisplayScores(metrics: FaceMetrics): {
  mogScore: number;
  cards: ScoreCard[];
  weakest: { id: string; label: string; score: number }[];
} {
  const s = metrics.scores;
  const mogScore = s.overall;

  // Same card set / labels as before — only score sources improved
  const cards: ScoreCard[] = [
    {
      id: "balance",
      label: "Balance",
      hint: "Left–right harmony",
      score: s.balance,
    },
    {
      id: "jaw",
      label: "Jaw sharpness",
      hint: "V-taper & definition",
      score: s.jawSharpness,
    },
    {
      id: "definition",
      label: "Jaw definition",
      hint: "Softness vs cut",
      score: s.jawDefinition,
    },
    {
      id: "eyes",
      label: "Eye lift",
      hint: "Hunter eyes energy",
      score: s.eyeLift,
    },
    {
      id: "cheeks",
      label: "Cheekbones",
      hint: "Midface projection",
      score: s.cheekbones,
    },
    {
      id: "upper",
      label: "Upper third",
      hint: "Forehead balance",
      score: s.upperThird,
    },
    {
      id: "shape",
      label: "Face shape",
      hint: "Your bone map",
      score: Math.round(metrics.faceShape.confidence * 100),
      valueLabel: metrics.faceShape.shape,
    },
  ];

  const labelMap: Record<string, string> = {
    balance: "Balance",
    jawSharpness: "Jaw sharpness",
    jawDefinition: "Jaw definition",
    eyeLift: "Eye lift",
    cheekbones: "Cheekbones",
    chin: "Chin",
    upperThird: "Upper third",
    harmony: "Harmony",
  };

  const weakest = weakestPillars(s, 3).map((w) => ({
    id: String(w.key),
    label: labelMap[w.key] ?? String(w.key),
    score: w.score,
  }));

  return { mogScore, cards, weakest };
}

/** Payload for tips API — friendly scores only */
export function toTipsPayload(metrics: FaceMetrics) {
  const { mogScore, cards, weakest } = toDisplayScores(metrics);
  return {
    mogScore,
    faceShape: metrics.faceShape.shape,
    scores: metrics.scores,
    cards: cards.map((c) => ({
      label: c.label,
      score: c.score,
      valueLabel: c.valueLabel,
    })),
    weakest,
  };
}
