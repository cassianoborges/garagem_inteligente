# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**AutoCastro** — a mobile-first vehicle registration PWA (max-width 480px). Users photograph vehicles, an AI (Google Gemini via OpenRouter) reads the plate and identifies the vehicle, then the user confirms/edits the data before saving.

The repo has two separate Node.js projects:
- **Root** — React + TypeScript + Vite frontend
- **`backend/`** — Express + TypeScript REST API

## Commands

### Frontend (root directory)
```bash
npm run dev      # Dev server on http://localhost:5173
npm run build    # Production build
npm run lint     # ESLint
npm run preview  # Preview production build
```

### Backend (`backend/` directory)
```bash
cd backend
npm run dev          # ts-node-dev with hot reload on port 3000
npm run build        # tsc → dist/
npm run start        # Run compiled dist/index.js
npm run db:migrate   # Create tables + seed admin user
npm run db:fix       # Apply schema fixes
```

### Running both together
Open two terminals — one for the frontend (root) and one for the backend (`backend/`). The Vite dev server proxies `/api` to `http://localhost:3000`.

## Deployment

The project is served in production behind these public domains (proxied from the VPS at `77.42.69.91`):

| Service  | Internal (VPS)          | Public URL                                    |
|----------|--------------------------|------------------------------------------------|
| Frontend | `http://77.42.69.91:5173` | `https://autocastro.cvconsultoria.com.br/`      |
| Backend  | `http://77.42.69.91:3005` | `https://autocastroback.cvconsultoria.com.br/`  |

- `vite.config.ts` lists `autocastro.cvconsultoria.com.br` in `allowedHosts` and dev-proxies `/api` to `http://localhost:3005`.
- `backend/.env` / `backend/.env.production` set `PORT=3005`, `CORS_ORIGINS=https://autocastro.cvconsultoria.com.br`, and `BASE_URL=https://autocastroback.cvconsultoria.com.br`.
- `backend/ecosystem.config.js` (PM2) runs the backend on `PORT: 3005`.

## Architecture

### Data flow for new vehicle registration
1. `NewVehiclePage` → user selects photo via `PhotoCapture`
2. POST `/api/ai/analyze` with `multipart/form-data` → backend calls OpenRouter (Gemini Flash 1.5) → returns `AIAnalysisResult`
3. Navigate to `ConfirmPage` with `{ analise, foto, preview }` in `location.state`
4. User edits pre-filled form (react-hook-form + zod validation)
5. POST `/api/veiculos` to create vehicle, then POST `/api/veiculos/:id/fotos` to upload photo
6. Redirect to `DetailPage`

### Authentication
- JWT-based; token stored in `localStorage` under key `token`, user JSON under `user`
- `useAuth` hook (React Context) exposes `login`, `register`, `logout`, `isAuthenticated`
- `src/lib/api.ts` is an axios instance that auto-injects the Bearer token and redirects to `/login` on 401
- Backend: `authMiddleware` in `backend/src/middleware/auth.ts` verifies JWT; attaches `req.user` (`{ userId, email }`)
- All `/api/veiculos` and `/api/ai` routes require auth; `/api/auth/login` and `/api/auth/register` are public

### Backend structure
- **`backend/src/db/pool.ts`** — PostgreSQL connection pool (Supabase, port 6543 for pooler). `query()` helper wraps `pool.query()`.
- **`backend/src/services/storage.ts`** — Supabase Storage client; uploads to `vehicle-images` bucket at path `vehicles/<timestamp>-<filename>`.
- **`backend/src/services/ai.ts`** — Sends base64 image to OpenRouter, returns parsed JSON vehicle data.
- **`backend/src/routes/veiculos.ts`** — All vehicle CRUD; vehicles are user-scoped (every query filters by `created_by = userId`).
- **`backend/src/routes/fotos.ts`** — Upload/delete/reorder vehicle photos.

### Database schema (3 tables)
- `usuarios` — id (UUID), nome, email (unique), senha_hash
- `veiculos` — id, placa, ano, modelo, cor, descricao, marca, chassi, created_by (FK → usuarios), criado_em, atualizado_em
- `fotos_veiculos` — id, veiculo_id (FK → veiculos, CASCADE), url, storage_path, ordem, created_at

### Frontend structure
- `src/lib/types.ts` — shared TypeScript interfaces (`Veiculo`, `FotoVeiculo`, `AIAnalysisResult`, etc.)
- `src/hooks/useVeiculos.ts` — stateful hook wrapping all vehicle API calls (fetch list, create, update, delete, get by id)
- `src/components/ui/` — `Button` and `Input` primitives used throughout
- Styling: Tailwind CSS with custom tokens (`brand-*`, `surface-*`), glass-morphism utility class `.glass` defined in `src/index.css`
- `public/` — static PWA assets served as-is by Vite: `manifest.webmanifest` (app name, icons, theme colors), `sw.js` (service worker), `icons/` (192/512/maskable PNGs), `favicon.svg`

## Environment Variables

Backend reads from `backend/.env`. Required variables:
```
DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME   # PostgreSQL (Supabase)
JWT_SECRET, JWT_EXPIRES_IN                     # Auth
OPENROUTER_API_KEY                             # AI image analysis
SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_BUCKET  # Storage
```

## Key Behaviors & Gotchas

- **Vehicle ownership**: all queries in `veiculos.ts` and `fotos.ts` filter by `created_by = req.user.userId` — users only see their own vehicles.
- **Note on backend route vs. frontend form**: The backend POST `/api/veiculos` currently requires `marca`, `modelo`, `ano`, and `chassi` as mandatory fields, but the frontend `ConfirmPage` form does not require them. Edits to either side should keep these in sync.
- **AI timeout**: The AI analyze endpoint has a 40-second client timeout (Axios) and 30-second server-side OpenRouter timeout.
- **Mobile-first layout**: `#root` is constrained to `max-width: 480px`. Use `min-h-dvh` (not `min-h-screen`) for full-height pages to account for mobile browser chrome.
- **Photo storage path**: stored as `vehicles/<timestamp>-<filename>` in Supabase. The `storage_path` column is used for deletion; `url` is the public CDN URL.
