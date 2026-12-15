# Ochin Doriya — *The Unknown Sea*

> *"In Bengali Sufi and Baul tradition, **ochin** is the unknowable, unseen reality beyond dogma, and **doriya** is the vast ocean of existence."*

**Ochin Doriya** is a real-time multiplayer naval combat web application that turns the fog-of-war Battleship grid into an atmospheric maritime voyage — engineered with **Abyssal Sea & Brass Cartography** aesthetics, strict TypeScript across client and server, Socket.IO real-time orchestration, and PostgreSQL persistence.

---

## Key Features

### Real-Time PvP & Shareable Voyages
- **Public Harbor & Private Rooms**: Create public lobbies or private matches with unambiguous 6-character room codes (e.g. `K7M9P2`) and direct `/room/:code` shareable invite URLs.
- **Configurable Combat Rules**: Choose `8×8`, `10×10`, or `12×12` charts, Classic / Skirmish / Armada / Custom fleet compositions (enforced `<= 50%` chart density), and toggle between **Bonus Turn on Hit** (classic streak) or **Alternating Turns**.
- **Server-Synced Timers & Graceful Recovery**: Authoritative server deadlines keep placement (90s), turn (30s), and disconnect (60s) countdowns drift-free. Opaque session tokens allow seamless, hijack-resistant reconnects on refresh.

### Tactical Single-Player AI
- Challenge three distinct computer ranks:
  - **Ensign (Easy)**: Unbiased random salvos.
  - **Captain (Medium)**: Hunt-and-target with collinear line-tracking across aligned hits.
  - **Admiral (Hard)**: Probability density heatmap over remaining unsunk vessels with parity bias and randomized tie-breaking.
- Practice matches against AI are automatically excluded from the ranked PvP Admiralty Registry.

### Abyssal Sea & Brass Cartography UX
- **Connected SVG Warship Hulls**: Custom vector silhouettes for Carrier, Battleship, Cruiser, Submarine, and Destroyer scaled cleanly across any grid size.
- **Tactile Fleet Placement**: Click-to-place, drag-and-drop from the dock, click-to-recall, and rotate via `R`, right-click, or button toggle.
- **Live Tactical HUD**: Crosshair coordinate targeting, vessel-sunk banners, dual fleet-status trackers, a real-time **Salvo Log** alongside **Battle Comms**, post-game **Enemy Fleet Reveal**, and a shared **Audio Console** combining ambient score, combat SFX, and Web Audio tactical synthesis.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Client (React 19 · TypeScript · Tailwind v4 · Vite)"]
    Pages["Entry · Harbor Lobby · /room/:code · Battle HUD"]
    Contexts["Socket · Sound · Toast · Player · Game Contexts"]
    DomainC["shipUtils · gridUtils · soundSynth"]
    Pages --> Contexts --> DomainC
  end

  subgraph Server["Server (Node.js · Express · TypeScript · Socket.IO)"]
    API["REST API (/health · /api/leaderboard · /api/rooms/:code)"]
    Sockets["Typed Socket Handlers & Validators"]
    Services["GameManager · GameSession · AI Tactician"]
    Repos["playerRepository · gameRepository"]
    Sockets --> Services
    Sockets --> Repos
    API --> Repos
  end

  DB[("PostgreSQL<br/>players · game_sessions · leaderboard view")]

  Contexts <-->|"Typed Socket.IO Events"| Sockets
  Pages -->|"HTTP JSON"| API
  Repos -->|"Parameterized SQL Pool"| DB
```

### Tech Stack
- **Frontend (`client/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router v7, Lucide Icons, Socket.IO Client, Vitest.
- **Backend (`server/`)**: Node.js, TypeScript, Express, Socket.IO, PostgreSQL (`pg`), Vitest.
- **Self-Contained Packages**: `client/` and `server/` are intentionally self-contained with zero cross-directory build dependencies so split root-directory deployments (Vercel=`client`, Render=`server`) work effortlessly.

---

## Project Structure

```text
battleship/
├── client/
│   ├── public/
│   │   ├── favicon.svg              # Ochin Doriya compass-rose emblem
│   │   └── sounds/                  # Combat SFX & ambient background score
│   ├── src/
│   │   ├── components/
│   │   │   ├── brand/               # BrandEmblem, CompassBackdrop, AppHeader, AppFooter
│   │   │   ├── game/                # WaitingRoom, ShipPlacement, DefensiveBoard, TacticalBoard, TurnBanner, BattleLog, ChatPanel, GameOverModal
│   │   │   ├── lobby/               # EntryPage, LobbyPage, CreateGameModal, SessionCard, JoinByCodeBar, LeaderboardPanel
│   │   │   ├── ships/               # ShipHullSvg, FleetStatusBar
│   │   │   └── ui/                  # SoundControl, ToastContainer
│   │   ├── context/                 # Socket, Sound, Toast, Player, Game providers
│   │   ├── domain/                  # shipUtils, gridUtils, soundSynth
│   │   ├── hooks/                   # useDeadlineTimer
│   │   ├── pages/                   # RoomRedirectPage (/room/:code)
│   │   └── types/                   # Strict client domain & Socket.IO event contracts
│   └── tests/                       # Vitest unit tests
└── server/
    ├── src/
    │   ├── config/                  # Validated environment config
    │   ├── db/                      # PostgreSQL pool, idempotent schema.sql, migrate.ts
    │   ├── domain/                  # shipLogic, validators, aiPlayer
    │   ├── repositories/            # playerRepository, gameRepository (atomic seat claiming)
    │   ├── routes/                  # Express REST API routes
    │   ├── services/                # GameSession, GameManager
    │   ├── socket/                  # Typed Socket.IO event handlers
    │   └── types/                   # Strict server domain & Socket.IO event contracts
    └── tests/                       # Vitest unit tests
```

---

## Local Development

### Prerequisites
- Node.js v18+
- PostgreSQL 14+

### 1. Configure Environment Variables
Copy the example templates and update with your local credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/battleship
PORT=3001
CLIENT_URL=http://localhost:5173
```

`client/.env`:
```env
VITE_SERVER_URL=http://localhost:3001
```

### 2. Install Dependencies & Apply Database Migration
Create a PostgreSQL database named `battleship`, then run the idempotent migration (safe on both fresh and existing databases):

```bash
cd server
npm install
npm run db:migrate
```

```bash
cd ../client
npm install
```

### 3. Run Locally

```bash
# Terminal 1 — Backend (http://localhost:3001)
cd server
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

### 4. Typecheck, Lint & Tests

```bash
# Server
cd server
npm run typecheck
npm test
npm run build

# Client
cd client
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Deployment Playbook

### Database: Supabase, Neon, or Railway (PostgreSQL)
1. Provision a PostgreSQL instance.
2. Execute `server/src/db/schema.sql` in the SQL Editor (or let the backend run its idempotent startup migration automatically).
3. Copy the connection URI for `DATABASE_URL`.

### Backend: Render (Web Service)
- **Root Directory**: `server`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `DATABASE_URL`: Production PostgreSQL connection string
  - `CLIENT_URL`: Production frontend URL (e.g. `https://your-app.vercel.app`)
  - `PORT`: `3001` (or Render's assigned port)

### Frontend: Vercel (Static / Vite)
- **Root Directory**: `client`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_SERVER_URL`: Deployed backend URL (e.g. `https://your-server.onrender.com`)
- **SPA Routing**: Add a rewrite for `/room/:code` to `index.html` via `client/vercel.json` (included).

---

## License & Credits

Developed by **M. R. Haque Jayeed** ([jayeed.dev](https://jayeed.dev)).

Licensed under the [MIT License](LICENSE).
