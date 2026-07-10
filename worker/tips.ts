export interface Env {
  GROQ_API_KEY: string;
  DB: D1Database;
}

interface Metrics {
  symmetry: { overall: number; leftRightDeviation: number };
  faceShape: { shape: string; confidence: number };
  proportions: Record<string, number>;
  scores?: {
    overall: number;
    balance: number;
    jawSharpness: number;
    jawDefinition: number;
    eyeLift: number;
    cheekbones: number;
    upperThird: number;
    chin: number;
    harmony: number;
  };
}

interface TipsReport {
  mogScore?: number;
  faceShape?: string;
  scores?: Metrics["scores"];
  cards?: { label: string; score: number | null; valueLabel?: string }[];
  weakest?: { id: string; label: string; score: number }[];
}

interface Tip {
  area: string;
  tip: string;
  priority: "high" | "low";
}

interface TipsResponse {
  tips: Tip[];
}

interface ScoreRow {
  id: string;
  username: string;
  score: number;
  created_at: number;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const SYSTEM_PROMPT = `You are a friendly looksmaxxing coach for a face-scan app called Mogger. Users care about attractiveness vibes, not medical jargon.

You receive a report with 0–100 pillar scores (balance, jaw sharpness, jaw definition, eye lift, cheekbones, chin, upper third, harmony), overall mog score, face shape, and weakest pillars.

Return exactly 3 short, hype-but-kind tips in this EXACT format — no extra text before or after:

## [area: balance]
tip content here
## [area: jaw]
tip content here
## [area: features]
tip content here

Tone rules:
- Friendly, supportive, looksmaxxing slang is fine (e.g. mewing, hunter eyes, glow-up, soft maxxing)
- Talk like a bro who wants them to improve, not a dermatologist
- NEVER mention lab terms: jawline angle, canthal tilt, midface ratio, leftRightDeviation, fwhr, gonial
- DO talk about: jaw sharpness, double chin / neck softness, cheekbones, eye tilt / hunter eyes, face balance, forehead, chin, face shape, hairline, skincare, lighting, posture, mewing, grooming

Content rules:
- Prioritize the WEAKEST pillars in the report when giving advice
- Cover three vibes: (1) balance, (2) jaw/chin/neck, (3) cheeks/eyes/harmony/features
- Make each tip concrete and doable (grooming, photo angles, mewing, hair, skincare, gym, lighting)
- 2–4 sentences max per tip
- Stay kind — roast gently if needed, never cruel`;

function parseTips(raw: string): Tip[] {
  const tips: Tip[] = [];

  const sectionRegex = /##\s*\[area:\s*(.+?)\]\s*([\s\S]*?)(?=\n##\s*\[|$)/gi;
  let match: RegExpExecArray | null;

  while ((match = sectionRegex.exec(raw)) !== null) {
    const area = match[1].trim().toLowerCase();
    const body = match[2].trim();

    if (body) {
      const normalized =
        area === "face shape" || area === "features"
          ? "features"
          : area === "symmetry"
            ? "balance"
            : area === "proportions" || area === "jawline"
              ? "jaw"
              : area;
      tips.push({
        area: normalized,
        tip: body,
        priority:
          normalized === "jaw" || normalized === "balance" ? "high" : "low",
      });
    }
  }

  if (tips.length === 0) {
    const lines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const body = lines.slice(0, 30).join("\n");
    if (body) {
      tips.push({ area: "general", tip: body, priority: "low" });
    }
  }

  return tips;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: CORS_HEADERS,
  });
}

function corsPreflight(): Response {
  return new Response(null, { headers: CORS_HEADERS });
}

async function handleTips(request: Request, env: Env): Promise<Response> {
  const body: { metrics: Metrics; report?: TipsReport } = await request.json();

  if (!body.metrics) {
    return json({ error: "Missing metrics" }, 400);
  }

  const report =
    body.report ??
    ({
      mogScore: body.metrics.scores?.overall ?? body.metrics.symmetry?.overall,
      faceShape: body.metrics.faceShape?.shape,
      scores: body.metrics.scores,
    } satisfies TipsReport);

  const groqRes = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "groq/compound",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Write 3 friendly looksmaxxing tips from this face report (use pillar scores + weakest areas; plain language only):\n${JSON.stringify(report, null, 2)}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    },
  );

  if (!groqRes.ok) {
    const errText = await groqRes.text();
    console.error("Groq API error:", groqRes.status, errText);
    return json({ error: `Groq API error: ${groqRes.status}` }, 502);
  }

  const groqData = (await groqRes.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const rawContent = groqData.choices?.[0]?.message?.content || "";

  if (!rawContent) {
    return json({ tips: [] });
  }

  const tips = parseTips(rawContent);
  const response: TipsResponse = { tips };
  return json(response);
}

function normalizeUsername(raw: string): string {
  return raw.trim().slice(0, 32);
}

function isValidClientId(id: string): boolean {
  // UUID v4-ish or any stable non-empty token from the device
  return id.length >= 8 && id.length <= 64;
}

/** Claim a unique username for this client device id. */
async function handleClaimUsername(
  request: Request,
  env: Env,
): Promise<Response> {
  const body = (await request.json()) as {
    username?: string;
    clientId?: string;
  };

  const username = body.username ? normalizeUsername(body.username) : "";
  const clientId = body.clientId?.trim() ?? "";

  if (!username || username.length < 1) {
    return json({ error: "Username must be 1–32 characters" }, 400);
  }

  if (!isValidClientId(clientId)) {
    return json({ error: "Invalid client id" }, 400);
  }

  const existingByName = await env.DB.prepare(
    `SELECT id, username FROM users WHERE username = ? COLLATE NOCASE`,
  )
    .bind(username)
    .first<{ id: string; username: string }>();

  if (existingByName && existingByName.id !== clientId) {
    return json({ error: "Username is already taken" }, 409);
  }

  const existingByClient = await env.DB.prepare(
    `SELECT id, username FROM users WHERE id = ?`,
  )
    .bind(clientId)
    .first<{ id: string; username: string }>();

  const now = Date.now();

  if (existingByClient) {
    // Same device may keep or rename if new name is free
    if (
      existingByClient.username.toLowerCase() !== username.toLowerCase()
    ) {
      await env.DB.prepare(
        `UPDATE users SET username = ? WHERE id = ?`,
      )
        .bind(username, clientId)
        .run();
    }
    return json({
      clientId,
      username,
      created: false,
    });
  }

  if (existingByName && existingByName.id === clientId) {
    return json({ clientId, username: existingByName.username, created: false });
  }

  try {
    await env.DB.prepare(
      `INSERT INTO users (id, username, created_at) VALUES (?, ?, ?)`,
    )
      .bind(clientId, username, now)
      .run();
  } catch (e) {
    // Race: unique constraint
    console.error("claim username insert failed", e);
    return json({ error: "Username is already taken" }, 409);
  }

  return json({ clientId, username, created: true });
}

async function handleSubmitScore(
  request: Request,
  env: Env,
): Promise<Response> {
  const body = (await request.json()) as {
    username?: string;
    score?: number;
    clientId?: string;
  };

  const username = body.username ? normalizeUsername(body.username) : "";
  const clientId = body.clientId?.trim() ?? "";
  const score = body.score;

  if (!username || username.length < 1) {
    return json({ error: "Username must be 1–32 characters" }, 400);
  }

  if (!isValidClientId(clientId)) {
    return json({ error: "Invalid client id" }, 400);
  }

  if (typeof score !== "number" || !Number.isFinite(score)) {
    return json({ error: "Invalid score" }, 400);
  }

  const owner = await env.DB.prepare(
    `SELECT id, username FROM users WHERE username = ? COLLATE NOCASE`,
  )
    .bind(username)
    .first<{ id: string; username: string }>();

  if (!owner) {
    return json(
      { error: "Username not registered. Claim a username first." },
      403,
    );
  }

  if (owner.id !== clientId) {
    return json({ error: "Username is already taken" }, 403);
  }

  const clamped = Math.max(0, Math.min(100, score));
  const id = crypto.randomUUID();
  const createdAt = Date.now();

  // Store the canonical claimed casing
  await env.DB.prepare(
    `INSERT INTO scores (id, username, score, created_at) VALUES (?, ?, ?, ?)`,
  )
    .bind(id, owner.username, clamped, createdAt)
    .run();

  return json({
    id,
    username: owner.username,
    score: clamped,
    createdAt,
  });
}

async function handleLeaderboard(url: URL, env: Env): Promise<Response> {
  const limitRaw = Number(url.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(100, Math.floor(limitRaw)))
    : 50;

  // One row per username — their personal best only.
  // On ties for the same user, keep the earliest run that hit that score.
  const { results } = await env.DB.prepare(
    `SELECT s.id, s.username, s.score, s.created_at
     FROM scores s
     INNER JOIN (
       SELECT username, MAX(score) AS max_score
       FROM scores
       GROUP BY username
     ) best
       ON best.username = s.username
      AND best.max_score = s.score
     INNER JOIN (
       SELECT username, score, MIN(created_at) AS first_hit
       FROM scores
       GROUP BY username, score
     ) earliest
       ON earliest.username = s.username
      AND earliest.score = s.score
      AND earliest.first_hit = s.created_at
     ORDER BY s.score DESC, s.created_at ASC
     LIMIT ?`,
  )
    .bind(limit)
    .all<ScoreRow>();

  const entries = (results ?? []).map((row, index) => ({
    rank: index + 1,
    id: row.id,
    username: row.username,
    score: row.score,
    createdAt: row.created_at,
  }));

  return json({ entries });
}

function pathOf(url: URL): string {
  return url.pathname.replace(/\/+$/, "") || "/";
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return corsPreflight();
    }

    const url = new URL(request.url);
    const path = pathOf(url);

    try {
      // Tips: POST / or POST /tips (backwards compatible)
      if (
        request.method === "POST" &&
        (path === "/" || path === "/tips")
      ) {
        return await handleTips(request, env);
      }

      if (request.method === "POST" && path === "/scores") {
        return await handleSubmitScore(request, env);
      }

      if (
        request.method === "POST" &&
        (path === "/usernames" || path === "/username")
      ) {
        return await handleClaimUsername(request, env);
      }

      if (request.method === "GET" && path === "/leaderboard") {
        return await handleLeaderboard(url, env);
      }

      if (request.method === "GET" && path === "/health") {
        return json({ ok: true });
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      console.error("Worker error:", err);
      return json({ error: "Internal server error" }, 500);
    }
  },
};
