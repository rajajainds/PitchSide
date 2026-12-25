# PitchSide

Real-time cricket intelligence platform powered by **Sportmonks Cricket API v2.0**, built with **Next.js 16** (static export), **Tailwind CSS v4** (*T20 Stadium Night* light/dark theme), **Fastify 5**, **WebSockets (`ws`)**, and **PostgreSQL** (with **PGlite** WASM fallback for local development).

> **Strict Real-Data Policy:** No mock matches, fake scores, dummy players, or fabricated commentary. When no real match is in play, live commentary and interactive match-day panels (`Predict`, `Table`, `Chat`, `Ask`) automatically enter standby mode instead of replaying completed matches.

---

## Architecture

| Layer | Tech | Free Hosting | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend (`frontend/`)** | Next.js 16 (static export), Tailwind CSS v4 | **Vercel** (Hobby) | Mobile-first client UI, live scores, scorecards, search, rankings, auth |
| **Backend (`backend/`)** | Fastify 5, `ws`, `jose`, `pg` / PGlite | **Render** (Free Web Service) | REST API (`/api/*`), WebSocket `/ws`, 60s Sportmonks live poller, auth |
| **Database** | PostgreSQL 17 | **Neon** (Free Tier) | Users (`fan`/`admin`), match state, ball feed, overs, predictions, chat |

- Shared API/WS types live in [`backend/src/contract.ts`](backend/src/contract.ts) and are imported as types only by [`frontend/src/lib/types.ts`](frontend/src/lib/types.ts).
- **Auth:** Email + OTP (`POST /api/auth/otp/request`, `POST /api/auth/otp/verify`) and Google Sign-In (`POST /api/auth/google`, verified against Google JWKS).
- **Security:** `SPORTMONKS_API_KEY` stays strictly on the backend (never exposed to the browser). Passwords use salted `node:crypto` `scrypt` hashes, JWTs expire in 7 days, and admin routes verify the user's `role` from PostgreSQL.

---

## Free Deployment Guide (Neon DB + Render + Vercel)

You can deploy the entire stack for **\$0/month without a credit card**. Follow the steps in this exact order so every URL and secret connects cleanly on the first try.

### Step 1: Push Repository to GitHub
1. Create a new repository on GitHub under your account.
2. Push your local `main` branch:
   ```powershell
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```

---

### Step 2: Create Free PostgreSQL on Neon
1. Sign in at [neon.tech](https://neon.tech) and click **Create Project** (e.g., `pitchside`).
2. Pick a region close to your Render service (e.g., Singapore or Frankfurt/US East).
3. Copy the **Connection string** from the Neon dashboard. It looks like:
   ```text
   postgresql://<user>:<password>@<endpoint>.neon.tech/<dbname>?sslmode=require
   ```
   *(Make sure `?sslmode=require` is included. PitchSide automatically applies schema tables from [`backend/src/db/schema.sql`](backend/src/db/schema.sql) on first backend boot.)*

---

### Step 3: Deploy Backend + WebSockets on Render
This repo includes [`render.yaml`](render.yaml) so you can deploy via **Blueprint** or manual Web Service setup.

1. Sign in at [render.com](https://render.com) → **New +** → **Web Service** (or **Blueprint** if importing `render.yaml`).
2. Connect your GitHub repository and configure:
   - **Name:** `pitchside-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Instance Type:** `Free`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add the following **Environment Variables** in Render:

   | Variable | Value | Notes |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Standard production mode |
   | `USE_PGLITE` | `false` | Forces real PostgreSQL (Neon) instead of local PGlite |
   | `DATABASE_URL` | `postgresql://...?sslmode=require` | Your Neon connection string from Step 2 |
   | `JWT_SECRET` | *(32+ char random string)* | Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `SPORTMONKS_API_KEY` | *(your Sportmonks token)* | **Backend-only** — never add to Vercel |
   | `GOOGLE_CLIENT_ID` | *(your Google Web Client ID)* | Same Client ID you will add to Vercel |
   | `CORS_ORIGIN` | `https://your-app.vercel.app` | Set temporarily to `*` or update right after Step 4 |
   | `AUTH_FALLBACK_OTP` | *(optional)* | Leave unset for default demo fallback or set a private code; see Security note below |

4. Deploy and wait for `/api/health` to return `{"status":"ok"}`.
5. Copy your Render URL, e.g. `https://pitchside-api.onrender.com` (no trailing slash).

> **Render Free Tier Note:** Free services spin down after **15 minutes** of no traffic and take ~30–60 seconds to cold-start on the next visit. On wake-up, the backend restores match state from Neon and re-polls Sportmonks automatically.

---

### Step 4: Deploy Frontend on Vercel
This repo includes [`frontend/vercel.json`](frontend/vercel.json) (`"framework": null`, `npm ci`, `npm run build`, `outputDirectory: "out"`, `cleanUrls: true`) for static export deployment.

1. Sign in at [vercel.com](https://vercel.com) → **Add New… → Project** → import your GitHub repository.
2. Set **Root Directory** to **`frontend`** (ensure **"Include source files outside the Root Directory in the Build Step"** stays enabled in Vercel **Project Settings → General** so `frontend` can read `backend/src/contract.ts`).
3. Leave overrides OFF to use [`frontend/vercel.json`](frontend/vercel.json), or set manually under **Build and Deployment**:
   - **Framework Preset:** `Other` *(prevents Vercel's Next.js adapter from expecting `.next/routes-manifest.json`)*
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `out`
4. Add **Environment Variables** in Vercel:

   | Variable | Value |
   | :--- | :--- |
   | `NEXT_PUBLIC_API_URL` | `https://pitchside-api.onrender.com` *(your Render URL, no trailing `/`)* |
   | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | *(same Google Web Client ID used on Render)* |

5. Click **Deploy** and copy your Vercel production URL (e.g. `https://pitchside.vercel.app`).
6. **Update Render `CORS_ORIGIN`:** Go back to **Render → Environment** and set `CORS_ORIGIN` to your exact Vercel URL (`https://pitchside.vercel.app`), then save to trigger a quick redeploy. *(Leaving `CORS_ORIGIN` blank during initial setup temporarily permits requests; set it to your exact Vercel URL once deployed.)*

---

### Step 5: Configure Google OAuth & Privacy Policy in Google Cloud Console
PitchSide uses Google Identity Services (client-side ID token button) in the browser and verifies the token's `audience` against Google JWKS on the backend. Because Google runs the sign-in flow inside the user's browser on Vercel, **Authorized JavaScript origins** must list your **Vercel frontend URL** (not your Render backend URL).

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **Google Auth Platform**:
   - **Branding:**
     - **App name:** `PitchSide`
     - **User support email:** your email (e.g. `rajajainds@gmail.com`)
     - **Application home page:** `https://pitchside.vercel.app`
     - **Application privacy policy link:** `https://pitchside.vercel.app/privacy` *(served by [`frontend/src/app/privacy/page.tsx`](frontend/src/app/privacy/page.tsx) and linked from both `/` and `/auth`)*
     - **Authorized domains:** `vercel.app`
     - **Developer contact email:** your email
   - **Audience:**
     - Switch User Type from *Internal* to **External** (**Make External**) so regular `@gmail.com` accounts do not hit `Error 403: org_internal`.
     - Click **Publish App** so any Google user can sign in (otherwise only manually added *Test users* can log in).
2. Go to **Clients → Create OAuth client ID** (or edit your existing Web client):
   - **Application type:** `Web application`
   - **Authorized JavaScript origins** *(exact origins, no trailing `/`):*
     - `https://pitchside.vercel.app` *(your Vercel URL)*
     - `http://localhost:3000` *(for local testing)*
     - `http://localhost` *(recommended by Google for local GIS)*
   - **Authorized redirect URIs:** Leave **empty**.
3. Copy the **Client ID** (`...apps.googleusercontent.com`) and verify it matches both `GOOGLE_CLIENT_ID` (Render) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (Vercel). *(Redeploy Vercel if you added/changed `NEXT_PUBLIC_*` variables after the first deploy.)*

---

### Privacy Policy, Data Stored & Security Checklist
- **Privacy Policy (`/privacy`):** [`frontend/src/app/privacy/page.tsx`](frontend/src/app/privacy/page.tsx) documents the exact data PitchSide collects and stores:
  - **PostgreSQL (`backend/src/db/schema.sql`):** `users` (email, display name, salted `scrypt` hash, `fan`/`admin` role), `matches`, `balls`, `overs`, `predictions`, and `chat_messages`.
  - **Browser storage:** 7-day session JWT (`pitchside_auth`) and theme preference (`pitchside_theme`).
  - **Data removal:** Account/chat deletion requests can be handled directly via Neon SQL Editor (`users`, `predictions`, `chat_messages`).
- **Never commit `.env` or `.env.local`** — both are in `.gitignore`.
- **Keep `SPORTMONKS_API_KEY` backend-only** — never expose it in `frontend/` or `NEXT_PUBLIC_*`.
- **Set a strict `CORS_ORIGIN` on Render** — match your exact Vercel URL (comma-separated if you also attach a custom domain).
- **Review `AUTH_FALLBACK_OTP`:** The Email + OTP fallback code (`123456789` by default) is intended for demo/portfolio testing when someone doesn't use Google Sign-In. Before opening to general public users, wire a real email/OTP provider or set `AUTH_FALLBACK_OTP` to a private secret on Render.

---

## Local Development (Windows PowerShell)

Use `npm.cmd` on Windows if PowerShell execution policy blocks `npm.ps1`.

### 1. Configure Local Env Files
- **`backend/.env`** (copy from [`backend/.env.example`](backend/.env.example)):
  ```env
  PORT=4000
  USE_PGLITE=true
  JWT_SECRET=replace-with-a-unique-random-secret-at-least-32-characters
  CORS_ORIGIN=http://localhost:3000
  GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
  SPORTMONKS_API_KEY=your-sportmonks-api-key
  ```
  *(To test locally against Neon instead of PGlite, set `USE_PGLITE=false` and `DATABASE_URL=<your-neon-url>`.)*
- **`frontend/.env.local`** (copy from [`frontend/.env.example`](frontend/.env.example)):
  ```env
  NEXT_PUBLIC_API_URL=http://localhost:4000
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
  ```

### 2. Install & Start Servers
```powershell
npm.cmd --prefix backend install
npm.cmd --prefix frontend ci

# Terminal 1: Backend (http://localhost:4000)
npm.cmd --prefix backend run start

# Terminal 2: Frontend (http://localhost:3000)
npm.cmd --prefix frontend run dev
```
Open **`http://localhost:3000`** (use `localhost`, not `127.0.0.1`, so Google Sign-In matches your authorized origin).

---

## Verification & Tests

```powershell
# Backend typecheck + unit/integration tests (uses PGlite)
npm.cmd --prefix backend run typecheck
npm.cmd --prefix backend run test

# Frontend typecheck + static export build
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build

# Frontend unit/component tests (requires Node >= 22.19 for jsdom/undici)
npm.cmd --prefix frontend run test
```

---

## API Overview

### Real Cricket Data (`/api/cricket/*`)
- `GET /api/cricket/live` — Truly in-play matches from Sportmonks `/livescores`
- `GET /api/cricket/results` — Completed matches (`leagueId`, `format`, `team`, `q`, `limit`)
- `GET /api/cricket/upcoming` — Scheduled matches in IST (`leagueId`, `format`, `window`, `limit`)
- `GET /api/cricket/matches/:id` — Full scorecard (batting, bowling, extras, FoW, Playing XI, compact commentary)
- `GET /api/cricket/series` — Active leagues/series
- `GET /api/cricket/series/:seasonId/standings` — Points table
- `GET /api/cricket/teams` — Men's international & league teams
- `GET /api/cricket/teams/:teamId/squad?seasonId=` — Squad (auto-falls back to women's country players for ranked women's teams)
- `GET /api/cricket/players/:playerId` — Player bio & multi-format career statistics
- `GET /api/cricket/rankings` — Official ICC team rankings (men & women)
- `GET /api/cricket/player-rankings?teamId=&seasonId=&format=&gender=` — Career-stats performance rankings for men and women
- `GET /api/cricket/search?q=` — Global search across matches, teams, and series

### Auth & Live Match Interactive (`/api/*`)
- `GET /api/health` — Server health check
- `POST /api/auth/otp/request`, `POST /api/auth/otp/verify`, `POST /api/auth/google`, `POST /api/auth/login`, `POST /api/auth/signup` — Auth endpoints
- `GET /api/matches/:id`, `GET /api/matches/:id/balls?since=` — Live match state & deliveries
- `GET /api/matches/:id/leaderboard?scope=all|cycle` — Fan prediction rankings (`All-Time` or current cycle)
- `POST /api/matches/:id/predictions`, `POST /api/matches/:id/chat`, `POST /api/matches/:id/ask` — Active while a real match is live (`409 MATCH_NOT_LIVE` otherwise)
- `POST /api/matches/:id/simulate` — Admin-only endpoint (`403` for non-admin)
- `WS /ws?matchId=demo&since=<lastSeq>` — Real-time updates with replay buffer
