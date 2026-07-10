import { API_CONFIG } from "./config";

export type LeaderboardEntry = {
  rank: number;
  id: string;
  username: string;
  score: number;
  createdAt: number;
};

export type SubmitScoreResult = {
  id: string;
  username: string;
  score: number;
  createdAt: number;
};

function baseUrl(): string {
  return API_CONFIG.baseUrl.replace(/\/+$/, "");
}

export async function submitScore(
  username: string,
  score: number,
  clientId: string,
): Promise<SubmitScoreResult> {
  const res = await fetch(`${baseUrl()}/scores`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, score, clientId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const message =
      err && typeof err === "object" && "error" in err
        ? String((err as { error: string }).error)
        : `Score submit failed: ${res.status}`;
    throw new Error(message);
  }

  return res.json();
}

export async function fetchLeaderboard(
  limit = 50,
): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${baseUrl()}/leaderboard?limit=${limit}`);

  if (!res.ok) {
    throw new Error(`Leaderboard fetch failed: ${res.status}`);
  }

  const data: { entries: LeaderboardEntry[] } = await res.json();
  return data.entries ?? [];
}
