# Mogger

Face scan → looksmax-style **mog score** → tips → leaderboard.

Mogger is an Expo / React Native app that captures a selfie, estimates facial structure from landmarks, scores pillars like balance, jaw, eye lift, and cheekbones, posts your best score under a username, and generates friendly looksmaxxing tips via a Cloudflare Worker + Groq.

Photos stay **on-device**. Only username + score (and metric payloads for tips) hit the network.

---

## Features

- **Welcome** — claim a **unique** username (bound to a device id; score rows still use their own UUIDs)
- **Camera scan** — Vision Camera front capture
- **Analysis** — geometry + weighted looksmax composite score
- **Results** — photo, mog score, breakdown cards
- **Tips** — markdown looksmax tips from the Worker
- **Leaderboard** — best score per username
- **Floating Cam / Leaderboard** tab bar

---

## Stack

| Layer | Tech |
|--------|------|
| App | Expo 52, React Native 0.76, Expo Router, Zustand |
| Camera | `react-native-vision-camera` |
| Storage | AsyncStorage (username, history) |
| API | Cloudflare Worker + D1 |
| AI tips | Groq chat completions |

---

## Project layout

```text
app/           # Expo Router screens
components/    # Shared UI (floating tab)
lib/
  geometry/    # Landmarks → metrics → scores
  api/         # Tips + leaderboard client
  mediapipe/   # Landmark helpers (demo mesh today)
store/         # Zustand stores
theme/         # Colors + typography (Supercell Magic)
worker/        # Cloudflare Worker (tips, scores, leaderboard)
assets/        # Icons, fonts
```

---

## Setup

### App

```bash
npm install
cp .env.example .env.local
# set EXPO_PUBLIC_TIPS_URL to your worker URL
npx expo start
```

Native (dev client / device):

```bash
npm run ios
# or
npm run android
```

Release APK:

```bash
cd android
NODE_ENV=production ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

### Worker

```bash
cd worker
npx wrangler secret put GROQ_API_KEY
npx wrangler d1 execute mogger-db --remote --file=./schema.sql
npx wrangler deploy
```

Scripts from repo root:

```bash
npm run worker:dev
npm run worker:deploy
npm run worker:db
```

---

## API (Worker)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/tips` or `/` | Generate looksmax tips from metrics/report |
| `POST` | `/scores` | `{ username, score }` → UUID row |
| `GET` | `/leaderboard?limit=50` | Best score per username |
| `GET` | `/health` | Health check |

Leaderboard returns **one row per username** (personal best).

---

## Scoring (high level)

`analyzeFace(landmarks)` produces:

1. **Symmetry** — left/right deviation  
2. **Proportions** — canthal tilt, jaw angle, thirds, FWHR, etc.  
3. **Looksmax pillars** (0–100) — balance, jaw sharpness/definition, eye lift, cheekbones, chin, upper third, harmony  
4. **Overall mog score** — weighted composite  

Display cards map those pillars into the results UI. Leaderboard posts `scores.overall`.

> Heuristic entertainment scoring — not medical or scientific ranking.

---

## Tests

```bash
npm test
```

---

## Env

| Variable | Where | Purpose |
|----------|--------|---------|
| `EXPO_PUBLIC_TIPS_URL` | app `.env.local` | Worker base URL |
| `GROQ_API_KEY` | Worker secret | Tips generation |

See `.env.example`. Never commit real keys.

---

## Website

Marketing site lives in `website/` and deploys to Cloudflare Pages:

```bash
npx wrangler pages deploy website --project-name=mogger
```

Production: **https://mogger.pages.dev**

---

## License

Private / all rights reserved unless otherwise noted.

Supercell Magic font is subject to [Supercell Fankit](https://fankit.supercell.com/) terms if redistributed.
