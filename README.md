# Pitchside — Frontend

Mobile-first web client for **Pitchside**: player identity, pickup games, turf booking, tournaments, training streaks, and leaderboards. Supports game modes **Football**, **Futsal**, and **Cricket**.

Built with **React 19**, **TypeScript**, **Vite**, **React Router**, **Tailwind CSS v4**, and **React Hook Form** + **Zod**. All data comes from the NestJS API in [`../backend`](../backend); there is no direct database or Supabase client in this app.

## Relationship to the backend

| Topic | Detail |
| --- | --- |
| API base | `VITE_API_BASE_URL` (default `http://localhost:3000`) — no trailing slash |
| Routes | All requests go to `{base}/api/v1/...` (see `src/shared/api/http.ts`) |
| Auth | Email/password via backend; JWT access + refresh tokens stored in `localStorage` |
| CORS | Backend `CORS_ORIGIN` must include this app’s origin (`http://localhost:5173` in dev) |
| OpenAPI | Optional: `VITE_API_DOCS_URL` → backend Swagger UI (default `http://localhost:3000/docs`) |
| Password reset | Backend emails a link to `PASSWORD_RESET_URL_BASE` (e.g. `http://localhost:5173/reset-password`) |

Start the **backend first** (it needs Postgres). Then run this app.

From the repo root:

```powershell
npm run dev:backend
npm run dev:frontend
```

Or from this folder:

```powershell
npm install
npm run dev
```

Dev server: **http://localhost:5173** (configured in `vite.config.ts`).

## Prerequisites

- **Node.js** 20+ (LTS recommended)
- A running **Pitchside backend** on the URL you set in `VITE_API_BASE_URL`
- Backend database migrated and (optionally) seeded — see [backend README](../backend/README.md)

## Environment

Copy the example file and adjust if your API is not on port 3000:

```powershell
Copy-Item .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | Backend origin, e.g. `http://localhost:3000` |
| `VITE_API_DOCS_URL` | No | Swagger UI link for developers (not used at runtime unless you open it manually) |

Vite only exposes variables prefixed with `VITE_`. Changes to `.env` require restarting `npm run dev`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Typecheck (`tsc -b`) + production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Project layout

```
src/
  app/           App shell and route table (routes.tsx)
  pages/         Route-level screens (games, bookings, profile, …)
  features/      Larger flows (onboarding, home dashboard, player card, find map)
  components/    Shared UI and layout (AppShell, BottomNav, forms)
  shared/
    api/         HTTP client, refresh-token handling, admin helpers
    auth/        Token storage, current user context, protected routes
    lib/         env, dates, game filters, utilities
    types/       Shared TypeScript types aligned with API shapes
```

Path alias: `@/` → `src/` (see `vite.config.ts` and `tsconfig`).

## Auth and API usage

- **Login / register** → `POST /api/v1/auth/login`, `POST /api/v1/auth/register`
- **Authenticated calls** → `Authorization: Bearer <accessToken>`
- **401 handling** → client attempts `POST /api/v1/auth/refresh` with the refresh token, then retries once
- **Protected UI** → wrapped in `<Protected>`; unauthenticated users are redirected to `/login`
- **Sign out** → clears tokens and calls backend logout where applicable

Public routes include `/login`, `/register`, `/forgot-password`, `/reset-password`, `/waitlist`, and `/partners/turf`. Most product routes live under `MainShell` (home, games, turfs, tournaments, profile, training, etc.).

## Production build

```powershell
npm run build
```

Set `VITE_API_BASE_URL` to your deployed API origin before building. Serve the `dist/` folder with any static host (CDN, Nginx, Vercel, etc.). Ensure the backend’s `CORS_ORIGIN` lists your frontend’s public URL.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `VITE_API_BASE_URL is required` | Missing or empty `.env` |
| CORS errors in the browser | Backend `CORS_ORIGIN` does not include `http://localhost:5173` (or your preview URL) |
| 401 on every request | Backend not running, wrong API URL, or expired/invalid tokens — try logging out and in again |
| Network failed / connection refused | Backend not started or wrong port |

## Further reading

- [Backend README](../backend/README.md) — API, database, env vars, Swagger, admin keys
- [Root README](../README.md) — monorepo scripts, Prisma commands, auth model overview
