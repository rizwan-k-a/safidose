# Safidose

Safidose is a calm, evidence-aware prescription safety prototype. It helps users identify medicines, assemble a prescription, and review unique medicine pairs without presenting an absent result as a guarantee of safety.

> **Important:** Safidose is educational decision support, not medical advice. Confirm prescriptions and interaction questions with a qualified clinician or pharmacist.

## What is implemented

- Editorial, responsive React interface following the supplied warm-neutral design reference.
- Home → patient context → prescription builder → interaction review flow.
- Medicine search by generic name, brand, ingredient, or category.
- Duplicate-safe multi-medicine selection and removal.
- Pairwise analysis for every unique selected-medicine pair.
- Explicit demonstration and incomplete assessment states with provenance text.
- Source-imported Indian medicine catalogue generated from the retained Indian Medicine Dataset files, with 253,973 product rows in the current import.
- Local API endpoints under `api/`, served by the Vite development server.
- No credentials are required for demo mode.

## Architecture

- React + TypeScript + Vite
- React Router
- TypeScript API handlers with typed request/response handling
- `data/processed/medicines.json` — normalized source-imported products
- `data/processed/interaction-records.json` — imported DDInter 2.0 records
- `src/data/medicines.ts` — isolated test/demo fixtures and duplicate helper
- `src/App.tsx` — routed user journey and reusable workflow UI
- `src/styles.css` — design tokens, responsive layout, and accessible states
- `api/` — health, search, medicine detail, analysis, and source-status endpoints
- `src/api/client.ts` — the only frontend API boundary
- `src/state/session.ts` — safe synthetic workflow persistence
- `tests/` — focused data, API, pair-analysis, and persistence tests

The browser uses the API for source-imported search, medicine detail retrieval, source status, prescription analysis, DDInter matching, and optional Gemini explanations. Gemini is server-side only and is intentionally not simulated: the UI retains deterministic findings when the explanation service is unavailable.

## Windows setup

Install Node.js 20 or newer, then from PowerShell:

```powershell
npm install
npm run data:import
npm run dev
```

`npm run dev` starts Vite and serves both the frontend and `/api/*` routes locally. No Vercel CLI or hosted service is required for development.

Open the local URL printed by Vite. The imported catalogue and DDInter analysis work without external credentials. Gemini, UMLS, and Meilisearch remain optional integrations.

`npm run data:import` expects the retained source files under `data/raw/` and regenerates the normalized files and manifests under `data/processed/` and `data/manifests/`. The current import uses the Indian Medicine Dataset, MedicineNutri CSV, the official PIB PMBJP annexure, and DDInter 2.0. Meilisearch is optional; when it is unavailable, the local API uses the imported catalogue fallback.

## Environment variables

Copy `.env.example` to `.env.local` when connecting hosted services:

```text
GEMINI_API_KEY=
UMLS_API_KEY=
MEILI_HOST=
MEILI_MASTER_KEY=
```

Keep all values server-side. Do not prefix them with `VITE_` and do not commit `.env.local`.

## API endpoints

- `GET /api/health`
- `GET /api/medicines/search?q=`
- `GET /api/medicines/:id`
- `POST /api/prescriptions/analyse` with `{ "medicineIds": ["indian:1", "indian:2"] }`
- `POST /api/explanations` with validated findings for optional server-side Gemini explanations
- `GET /api/sources/status`

All endpoints validate methods and inputs and return JSON errors without internal details. Search and analysis use the locally imported catalogue and DDInter records. RxNorm/UMLS mapping and Meilisearch acceleration still require configuration and verification. Gemini only explains deterministic findings; it is not used to invent interaction records or severity.

## Tests and build

```powershell
npm run typecheck
npm test
npm run build
npm audit --omit=dev
```

The type check includes both `src/` and `api/`. API tests invoke the handlers with mocked request/response objects; local endpoint verification should be performed with `npm run dev`.

## Data and limitations

The current dataset is local and source-imported. The current manifest records 253,973 Indian product rows and 222,383 DDInter rows. These sources are not a complete clinical interaction system; DDInter is incomplete and may contain errors. UMLS and RxNorm provide terminology and normalized identities, not complete Indian brand coverage.

## Local preview

The Vite preview server serves the built frontend. API routes are available during `npm run dev`; use a serverless adapter of your choice if deploying the `api/` handlers elsewhere.

```powershell
npm run build
npm run preview
```
