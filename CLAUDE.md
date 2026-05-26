# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A mobile-first Vue 3 SPA personality quiz game with a lucky draw (lottery) feature. Built with Vite + Vue 3, deployed as a WeChat-compatible mini-H5 page. Users answer 9 questions → get a personality result → spin a lottery wheel → fill in a form to claim their prize.

## Development Commands

```bash
npm install           # Install frontend dependencies
npm run dev           # Start Vite dev server with proxy to localhost:3001
npm run build         # Production build → dist/
npm run preview       # Preview production build locally

# Server (separate package, runs on port 3001)
cd server && npm install && npm start
```

The Vite dev server proxies `/api` requests to `http://localhost:3001` (see `vite.config.js`), so the Express backend must be running for the form submission and admin features to work.

## Architecture

### Frontend (`src/`)

- **`src/store/index.js`** — Simple reactive store (`Vue.reactive`), no Pinia/Vuex. Manages `currentPage` (page routing), `answers`, `personalityResult`, `lotteryResult`, `formData`, and modal states.
- **`src/App.vue`** — Root component. Routes pages based on `store.currentPage` via `v-if`. Supports `?admin=1` URL param to go directly to admin page. Handles global background music with a floating toggle button. Auto-shows `RuleModal` on mount.
- **Pages** (`src/pages/`): `HomePage` → `TestPage` (9 questions) → `ResultPage` → `LotteryPage` → `FormPage`. `AdminPage` is accessible via `?admin=1`.
- **Config** (`src/config/`):
  - `questions.js` — 9 quiz questions with A/B/C/D options and the `calculatePersonality()` function that maps answers to 6 personality types via weighted scoring.
  - `personalities.js` — 6 personality types with names, descriptions, images, and coin details (gold/silver commemorative coins).
  - `lottery.js` — 10-sector wheel config with `PRIZES` (first/second/third/lucky/none/retry), `drawPrize()` weighted random function (total weight=23, ~21.7% win rate), and `WHEEL_OFFSET` for initial rotation.

### Backend (`server/`)

Express server on port 3001:
- `POST /api/submit` — Validates name/phone/address/prizeLevel, dedup by phone (Chinese mobile format `1[3-9]\d{9}`), appends to `server/data/entries.jsonl`.
- `GET /api/entries` — Admin-only (Bearer token via `ADMIN_PASSWORD` env or default `lucky2026`), supports `?export=csv`.
- `GET /api/health` — Health check.

### Assets

- PSD source files in `design/` — used for exporting assets.
- Scripts in `scripts/` for PSD analysis (`analyze-psd.mjs`) and Q4 image export (`export-q4.mjs`, `export-q4-jimp.mjs`).
- Image optimization scripts (`optimize-images.mjs`, `optimize-images-v2.mjs`) using sharp.

### Key Patterns

- **Routing**: No vue-router. Page navigation is handled by `setPage()` mutating `store.currentPage`.
- **Images**: Uses WebP format in `/assets/`. PSD exports are saved as layer images.
- **No build test/lint**: No test framework or linter configured.
- **Deployment**: Uses the `deploy-lucky-disposition` skill to deploy to a production server via nginx.
