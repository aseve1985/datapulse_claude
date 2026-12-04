# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (tsx runs server.ts + Vite HMR)
npm run build        # Build frontend with Vite (output: dist/)
npm run build:server # Bundle server.ts with esbuild (output: dist/server.mjs)
npm start            # Run compiled server (production)
npm run lint         # TypeScript type check only (no emit)
npm run clean        # Remove dist/
```

No test suite exists in this project.

## Architecture Overview

Single-repo: **Express backend + React/Vite frontend**, served from the same process. In dev, Express uses Vite in middleware mode (`middlewareMode: true`). In production, Express serves the compiled `dist/` folder with SPA fallback.

```
server.ts          Express API + Vite middleware (dev) / static serving (prod)
src/App.tsx        Root component — auth check, view routing, module selection
src/components/    LandingPage, DashboardView, ChatPanel, LoginView
src/services/      gemini.ts (AI + data digest), api.ts (S3 fetch)
src/businessContext.ts  Formatting rules + terminology injected into every AI prompt
tools_libgot/      Standalone HTML tools, served at /tools/:filename
```

## Routing

**Frontend:** No router library. Uses `window.history.pushState()` + `popstate` listener. Only two views: `'landing'` and `'dashboard'`, toggled via `currentView` state in App.tsx.

**Backend route groups:**
- `/api/auth/status` — IAP validation + permissions from Google Sheet
- `/api/sales-s3` — Parquet data from S3 (1-hour in-memory cache)
- `/api/reports` — CRUD for saved reports (persisted in Google Sheet)
- `/api/ai/insights` + `/api/ai/chat` — Gemini endpoints (structured + free-form)
- `/api/exchange-rates` — Cached ARS/COP rates
- `/tools/:filename` — Serves files from `tools_libgot/` (bypasses Vite SPA fallback via explicit `res.sendFile`)

## Authentication

Google Cloud IAP in production. Header `x-goog-authenticated-user-email` carries the identity. Dev fallback chain: `test_email` query param → `DEV_DEFAULT_EMAIL` env var → guest mode.

**Permissions** are read from a Google Sheet (`PERMISSIONS_SPREADSHEET_ID`), cached 5 minutes in memory. "Todas"/"Todos" grants `hasAllAccess`. Module names in the sheet map to IDs: Ventas→sales, Cobranzas→collections, etc.

## Data Flow

1. User selects a module → `App.handleSelectModule()` navigates to dashboard.
2. Dashboard triggers `handleFetchData(dateRange)`:
   - **API modules**: `GET /api/sales-s3` downloads parquet from S3, filters by date, returns JSON.
   - **File uploads**: Parsed client-side (PapaParse for CSV, XLSX for Excel, pdfjs for PDF).
   - **Google Sheets**: `GET /api/sheets/fetch` proxies via service account, returns CSV.
3. Dashboard computes a **data digest** in `src/services/gemini.ts` — column inference (numeric/date/categorical), country-based aggregations, monthly rollups, top-10 segments — and sends it to Gemini instead of raw rows.
4. `POST /api/ai/insights` returns structured JSON (`{ summary, insights, recommendation, calculation_explanation }`) enforced via Gemini's schema.
5. Token usage is logged to a `tokens` tab in the same Google Sheet.

## Key Environment Variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Google Gemini AI |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | JSON credentials for Sheets/Drive |
| `PERMISSIONS_SPREADSHEET_ID` | Sheet with users, reports, tokens tabs |
| `BI_API_KEY` | Fallback external BI API |
| `AWS_REGION` | S3 region (default: us-east-1) |
| `DEV_DEFAULT_EMAIL` | Dev identity fallback |
| `DISABLE_HMR` | Set `"true"` to disable Vite WebSocket HMR (useful behind IAP/corp proxies) |

AWS credentials are picked up from the environment automatically (standard SDK chain).

## Non-Obvious Decisions

- **Data digest instead of raw data to Gemini**: `gemini.ts` pre-aggregates data client-side before sending to the AI. This reduces token cost and keeps prompts under the context limit. Modifying AI behavior means editing this digest logic, not just the prompt.
- **Business context module** (`src/businessContext.ts`): Formatting rules (1.000.000 dot-thousands, 15,50% comma-decimals) and business terminology are injected as a template literal into every Gemini prompt. Keep this in sync if business rules change.
- **Never mix ARS + COP totals**: Enforced in both the data digest and the business context prompt. Insights are always per-country.
- **Saved reports store filter state**: The `filtros` JSON field in the reports sheet persists `{ startDate, endDate, filterSlots, cardConfigs, chartConfigs }`. Loading a report restores the full dashboard configuration.
- **S3 parquet key is hardcoded** in server.ts: `platinum_ia/ventas_multipais/ventas_platinum.parquet`. Change here if the data lake path changes.
- **Gemini model**: `gemini-3-flash-preview`. Structured output uses `responseMimeType: "application/json"` with an explicit schema.
- **Modo claro (paleta de Anticipo)**: la clase `light` en `<html>` (la pone el script de `index.html` y `src/theme.ts`, clave `datapulse-theme` en localStorage, compartida con las herramientas de `/tools/`) redefine en `src/index.css` las variables `--color-slate-*` (fondo menta, tarjetas blancas), `--color-zinc-*` (texto verde oscuro y gris de marca), `--color-blue-*` e `--color-indigo-*` (acento → verdes de marca), los tonos 200/300/400/900/950 del resto de los acentos y overrides fuera de `@layer` para `hover:bg-blue-500` y `text-blue-500`. **Marca solo en interfaz**: los datos conservan su semántica (positivo en emerald-700 `#047857` con signo, rojo y ámbar sin cambios) y nunca van en verde de marca; un número o categoría pintado con `blue`/`indigo` lleva `light:text-[#2563eb]` (o el color original) para quedar azul en claro, y en `/tools/` usa las variables `--data-*`. Usar `text-zinc-50` en vez de `text-white` salvo sobre fondos de acento sólidos (500–700). Gráficos: `useChartTheme()` de `src/chartTheme.ts` (Chart.js con `k.chart()` y `k` en las dependencias del efecto; Recharts con `k.ui`, que incluye `primary`/`secondary`/`scatter` para los gráficos genéricos de DashboardView). FlujoFinanciero usa variables `--ff-*` (`--ff-blue` es el dato "Proy:" y queda azul).

## Versión de la web

En cada cambio que se haga en la web, revisar `version` en `package.json` y subirla a mano: **patch** para arreglos (1.1.0 → 1.1.1) y **minor** para funciones nuevas (1.1.0 → 1.2.0). Solo se edita `package.json`: `package-lock.json` no se toca. La etiqueta de versión (`VersionBadge`, en el pie de la web) la toma de ahí al armar la web.
