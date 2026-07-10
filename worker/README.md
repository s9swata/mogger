# Mogger Worker

Cloudflare Worker powering tips, score storage, and leaderboard.

## Endpoints

- `POST /tips` — looksmax tips (Groq). Body: `{ metrics, report? }`
- `POST /scores` — insert score `{ username, score }`
- `GET /leaderboard` — best score per username
- `GET /health` — liveness

## D1

Schema: `schema.sql`  
Binding: `DB` → `mogger-db` (see `wrangler.jsonc`)

```bash
npx wrangler d1 execute mogger-db --remote --file=./schema.sql
```

## Secrets

```bash
npx wrangler secret put GROQ_API_KEY
```

## Deploy

```bash
npx wrangler deploy
```
