# AGENTS.md — Ochin Doriya

Instructions and architectural invariants for AI coding agents working in this repository.

## 1. Project Identity & Design System

- **Product Name**: **Ochin Doriya** (*The Unknown Sea*) — real-time multiplayer naval strategy & tactical fog-of-war game.
- **Language / Script**: Use **English / Latin script only** in all UI copy, titles, headers, footers, and documentation (do not add Bangla/Bengali script).
- **Visual Direction**: **Abyssal Sea & Brass Cartography** (dark theme only).
  - Palette tokens live in `client/src/index.css` (`@theme`): abyssal surfaces (`abyss`, `deep`, `trench`, `chart`, `sea-line`), brass accents (`brass`, `brass-light`, `brass-dim`), sonar/signal (`sonar`, `signal`), and combat states (`flare`, `ember`, `victory`).
  - Typography: `Cormorant Garamond` (`font-display`), `Plus Jakarta Sans` (`font-sans`), `JetBrains Mono` (`font-mono` for coordinates, timers, room codes, telemetry).
  - Use Lucide icons and bespoke SVGs (`ShipHullSvg`, `BrandEmblem`) — do not use raw emojis in UI chrome or HUD indicators.

## 2. Repository Architecture & Deployment Boundary

`client/` and `server/` are **intentionally self-contained TypeScript packages**:

- **Vercel** deploys `client/` (`Root Directory: client`, SPA rewrites in `client/vercel.json`).
- **Render** deploys `server/` (`Root Directory: server`, `Build Command: npm install && npm run build`, `Start Command: npm start`).
- **Hard Rule**: Never introduce cross-directory imports (e.g., `../shared` or `../server`) across `client/` and `server/`. Keep both packages independently buildable.

```text
client/
├── src/
│   ├── components/brand/   # BrandEmblem, CompassBackdrop, AppHeader, AppFooter
│   ├── components/game/    # WaitingRoom, ShipPlacement, DefensiveBoard, TacticalBoard, TurnBanner, BattleLog, ChatPanel, GameOverModal
│   ├── components/lobby/   # EntryPage, LobbyPage, CreateGameModal, SessionCard, JoinByCodeBar, LeaderboardPanel
│   ├── components/ships/   # ShipHullSvg, FleetStatusBar
│   ├── components/ui/      # SoundControl, ToastContainer
│   ├── context/            # SocketContext, SoundContext, ToastContext, PlayerContext, GameContext
│   ├── domain/             # shipUtils, gridUtils, soundSynth
│   ├── hooks/              # useDeadlineTimer
│   ├── pages/              # RoomRedirectPage (/room/:code)
│   └── types/              # game.ts, socket.ts
└── tests/                  # Vitest unit tests

server/
├── src/
│   ├── config/env.ts       # Validated environment config
│   ├── db/                 # pool.ts, schema.sql, migrate.ts
│   ├── domain/             # shipLogic.ts, validators.ts, aiPlayer.ts
│   ├── repositories/       # playerRepository.ts, gameRepository.ts
│   ├── routes/api.ts       # REST API (/health, /api/leaderboard, /api/rooms/:code)
│   ├── services/           # gameSession.ts, gameManager.ts
│   ├── socket/             # registerSocketHandlers.ts
│   └── types/              # game.ts, socket.ts
└── tests/                  # Vitest unit tests
```

## 3. Commands Reference

### Server (`server/`)
```bash
npm --prefix server run dev        # Start dev server with tsx watch (port 3001)
npm --prefix server run typecheck  # tsc --noEmit
npm --prefix server test           # Vitest unit test suite
npm --prefix server run build      # Compile TypeScript to server/dist/
npm --prefix server start          # Run compiled server (node dist/server.js)
npm --prefix server run db:migrate # Run idempotent PostgreSQL migration
```

### Client (`client/`)
```bash
npm --prefix client run dev        # Start Vite dev server (port 5173)
npm --prefix client run typecheck  # tsc --noEmit
npm --prefix client run lint       # ESLint (must pass with 0 errors, 0 warnings)
npm --prefix client test           # Vitest unit test suite
npm --prefix client run build      # Typecheck + production Vite build to client/dist/
```

## 4. Technical Invariants (Must Preserve)

### Shared Contract Lockstep
- When modifying Socket.IO events or payloads, update **both** `server/src/types/socket.ts` and `client/src/types/socket.ts` (and matching types in `types/game.ts`) in the same change.
- Keep canonical ship classes and sizes aligned between `server/src/domain/shipLogic.ts` and `client/src/domain/shipUtils.ts`:
  - `carrier` (5), `battleship` (4), `cruiser` (3), `submarine` (3), `destroyer` (2)
  - Allowed grid sizes: `8`, `10`, `12`; maximum fleet coverage: `<= 50%`.

### Server Authority & Security
- Validate every untrusted socket payload through `server/src/domain/validators.ts` and `validatePlacement()` before mutating game state or writing to PostgreSQL.
- Claim waiting PvP seats atomically via `claimWaitingSeat()` in `server/src/repositories/gameRepository.ts` to prevent concurrent join race conditions.
- Require verified `playerId` + opaque `sessionToken` on `rejoin-game` — never trust raw display names for session recovery.
- Keep timers server-authoritative: emit epoch millisecond deadlines (`placementDeadline`, `turnDeadline`, `disconnectDeadline`) so clients compute drift-free countdowns via `useDeadlineTimer`.
- Never reveal unhit enemy ship positions during active play; only transmit sunk ships (`sunkShip`) during combat and full boards (`hostBoard`, `guestBoard`) inside `game-over`.
- Exclude AI practice matches (`is_ai_game = true`) from PvP leaderboard and player career stats updates.
- Server uses Node ESM (`"module": "NodeNext"`) — always use `.js` extensions on relative imports in `server/src/**/*.ts`.

### Database Migrations
- All changes to `server/src/db/schema.sql` MUST be **additive and idempotent** (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `CREATE OR REPLACE VIEW`).
- `runMigrations()` runs automatically on server startup and manually via `npm --prefix server run db:migrate`; never write destructive statements (`DROP TABLE`, `TRUNCATE`) in `schema.sql`.

### Client React 19 & State Rules
- Respect `eslint-plugin-react-hooks` strict rules: never call `setState` synchronously inside `useEffect` bodies — derive state during render or update inside event/subscription callbacks.
- Route all sound effects and BGM through `SoundContext` (`useSound`) — never create standalone `Audio` instances or local mute states in individual components.
- The client backend URL env var is `VITE_SERVER_URL` (read in `client/src/context/SocketContext.tsx`).
- Keep `client/src/components/ships/ShipHullSvg.tsx` aligned via percentage CSS Grid overlays so vessels scale identically across `8×8`, `10×10`, and `12×12` charts.

## 5. Security & Environment Hygiene

- Never commit `.env` or `.env.local` files (`server/.env` and `client/.env` are gitignored).
- Keep `server/.env.example` and `client/.env.example` updated with generic placeholders whenever adding new environment variables.
- Never hardcode real credentials, local home paths, usernames, or private hostnames in code, tests, fixtures, or documentation.

## 6. Verification Checklist Before Finishing Changes

1. Run `npm --prefix server run typecheck && npm --prefix server test && npm --prefix server run build`.
2. Run `npm --prefix client run typecheck && npm --prefix client run lint && npm --prefix client test && npm --prefix client run build`.
3. If database schema changed, test `npm --prefix server run db:migrate` against PostgreSQL.
4. For UI or socket flow changes, verify live behavior in the browser and confirm zero console errors/warnings.
