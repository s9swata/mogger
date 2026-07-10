import type { FaceMetrics } from "../geometry/index";
import { toTipsPayload } from "../geometry/displayScores";
import { API_CONFIG } from "./config";

export type Tip = {
  area: string;
  tip: string;
  priority: "high" | "low";
};

type TipsResponse = {
  tips: Tip[];
};

const cachedResults = new Map<string, TipsResponse>();

function cacheKey(metrics: FaceMetrics): string {
  const s = metrics.scores;
  return [
    s.overall,
    s.balance,
    s.jawSharpness,
    s.eyeLift,
    s.cheekbones,
    metrics.faceShape.shape,
  ].join("|");
}

export async function fetchTips(
  metrics: FaceMetrics,
  endpoint: string = API_CONFIG.baseUrl,
): Promise<TipsResponse> {
  const key = cacheKey(metrics);
  const cached = cachedResults.get(key);
  if (cached) return cached;

  const payload = toTipsPayload(metrics);
  const url = endpoint.replace(/\/+$/, "");
  const res = await fetch(`${url}/tips`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metrics, report: payload }),
  });

  if (res.status === 404) {
    const fallback = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metrics, report: payload }),
    });
    if (!fallback.ok) {
      throw new Error(`Tips API error: ${fallback.status}`);
    }
    const data: TipsResponse = await fallback.json();
    cachedResults.set(key, data);
    return data;
  }

  if (!res.ok) {
    throw new Error(`Tips API error: ${res.status}`);
  }

  const data: TipsResponse = await res.json();
  cachedResults.set(key, data);
  return data;
}
