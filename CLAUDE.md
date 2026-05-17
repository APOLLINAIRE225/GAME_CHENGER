# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GAME CHENGER is a real-money multiplayer mini-game platform (currency: XAF). Players pay an entry fee (`mise`) to join a tournament and compete across randomized rounds of mini-games. The winner takes the prize pot. Three sub-projects:

- `backend/` — NestJS API + Socket.IO game engine (port 4000)
- `frontend/` — Next.js 16 web app (port 3000)
- `mobile/` — Expo/React Native app

## Commands

### Backend (`cd backend`)
```bash
npm run start:dev    # dev with watch
npm run build        # compile TypeScript
npm run lint         # ESLint --fix
npm test             # Jest unit tests
npm run test:e2e     # end-to-end tests
```

### Frontend (`cd frontend`)
```bash
npm run dev          # Next.js dev server (binds 0.0.0.0)
npm run build        # production build
npm run lint         # ESLint
npx tsc --noEmit     # type-check only
```

### Mobile (`cd mobile`)
```bash
npm start            # Expo dev server
npm run android      # Android emulator
npm run ios          # iOS simulator
```

## Architecture

### Backend modules
- `auth/` — JWT registration/login, `JwtAuthGuard`, strategy reads `sub` (user id) from token
- `wallet/` — ledger with `WalletTransaction` entries; `debit`/`credit` helpers; admin endpoints for stats, users, withdrawals
- `deposit/` — manual Mobile Money deposit flow (user submits proof, admin approves/rejects)
- `tournament/` — `TournamentService` (DB persistence) + `TournamentGateway` (Socket.IO game loop)
- `seed/` — dev seeding via `SeedModule`
- `entities/` — all TypeORM entities in one flat directory

### Tournament game loop (entirely in-memory)
`TournamentGateway` holds all live state in `this.rooms: Map<id, ActiveTournament>`. If the backend restarts, active games are lost. The gateway handles:
- Matchmaking: players join a waiting room; countdown starts at 2 players (90s) or when full (5s)
- Rounds: 7 mini-game types randomly ordered — `quiz`, `prediction`, `devinette`, `memory`, `reflexe`, `calcul_flash`, `chronology`
- Player reconnection: `resume_tournament` event replays the current phase state
- Spectators: join via `spectate_tournament`, go into a separate `spectators:<id>` room
- Live dashboard: any socket can join the `live_dashboard` room via `subscribe_live_dashboard`

**Known quirk:** `devinetteIndex` is a class-level field, not room-level — concurrent `devinette` rounds across multiple rooms will conflict.

### Tournament levels
| Level | Mise (XAF) | Prize (XAF) | Max players |
|-------|-----------|------------|-------------|
| V1    | 500       | 2 500      | 6           |
| V2    | 2 000     | 10 000     | 6           |
| V3    | 5 000     | 25 000     | 6           |
| V4    | 10 000    | 60 000     | 7           |

### Frontend
- Next.js rewrites `/api/*` → `http://localhost:4000/api/*` (see `next.config.ts`)
- `NEXT_PUBLIC_WS_URL` env var controls the WebSocket target (default: `http://localhost:4000`)
- Auth token stored in `localStorage` as `gc_token`; read by `frontend/lib/api.ts` and passed manually to Socket.IO events
- Global state via Zustand (`frontend/lib/store.ts`): `user`, `token`, `balance`, `hydrated`
- Single Socket.IO instance in `frontend/lib/socket.ts` connecting to `/game` namespace
- All API calls go through `frontend/lib/api.ts` (typed wrappers around `fetch`)

### Database
PostgreSQL via TypeORM. `synchronize: true` in non-production — schema auto-migrates on start. No migration files.

## Environment Variables

Backend (`.env`, see `.env.example`):
```
PORT=4000
FRONTEND_URL=http://localhost:3000
JWT_SECRET=...
JWT_EXPIRES_IN=7d
DB_HOST / DB_PORT / DB_USER / DB_PASS / DB_NAME
SUPABASE_URL / SUPABASE_SERVICE_KEY
ADMIN_MTN_NUMBER / ADMIN_MOOV_NUMBER / ADMIN_ORANGE_NUMBER
STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET
```

Frontend (`.env.local`):
```
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

## Delivery Rule

Before declaring any feature done: verify backend and frontend servers are running (`lsof -i :3000 -i :4000`), start them if needed, then test affected endpoints with curl + JWT token and confirm HTTP 200 on impacted pages.
