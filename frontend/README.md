# LoadLoop — Smart Freight Matching & Cost Reduction Platform

LoadLoop is a freight coordination platform that helps small and medium-sized businesses reduce transport costs and helps truck operators use their vehicle capacity more efficiently.

This repository contains the **frontend** application, built as a hackathon prototype. The backend is developed separately (Python + FastAPI) and lives in the `backend/` folder.

---

## Project Structure

```
LoadLoop/
├── frontend/          ← this project (React + TypeScript + Vite)
│   ├── src/
│   │   ├── api/       Central API service layer (axios)
│   │   ├── components/ Reusable UI components
│   │   ├── hooks/     React hooks (async data fetching)
│   │   ├── lib/       Formatting & utility helpers
│   │   ├── mock/      Simulated demo data
│   │   ├── pages/     One file per sidebar page
│   │   ├── types/     Shared TypeScript domain types
│   │   ├── App.tsx    Router + layout
│   │   └── main.tsx   Entry point
│   ├── public/
│   ├── package.json
│   ├── .env.example
│   └── ...
├── backend/           ← developed separately with Claude AI (FastAPI)
└── README.md
```

> If you downloaded only the `frontend/` folder, place it inside a `LoadLoop/` root folder next to the `backend/` folder so the structure above matches.

---

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — dev server & build tool
- **Tailwind CSS** — styling
- **Lucide React** — icons
- **React Router** — client-side navigation
- **Recharts** — charts
- **Leaflet** — interactive maps
- **Axios** — backend HTTP communication

---

## Getting Started

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Configure environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

`.env.example`:

```env
# Base URL for the LoadLoop backend API (FastAPI)
VITE_API_BASE_URL=http://localhost:8000/api/v1

# Set to "true" to force mock mode and skip all live API calls
VITE_USE_MOCK=true
```

- While the backend is not yet running, keep `VITE_USE_MOCK=true`. The app will use realistic simulated data and clearly label it as simulated.
- Once the backend is live, set `VITE_USE_MOCK=false` to send real requests to `VITE_API_BASE_URL`.

### 3. Run the dev server

```bash
npm run dev
```

The app opens on a role chooser with three consoles: **Merchant** (`/merchant`), **Transporter** (`/transporter`) and **Admin** (`/admin`).

Merchant requests, transporter offers, trip stages and both profiles are saved in the browser (`localStorage`) until the backend has endpoints for them, so the two sides only see each other in the same browser and these deals do not change the backend fleet.

### 4. Build for production

```bash
npm run build
```

Type-checks and outputs static files to `dist/`.

---

## Pages

The pages are spread across the console tabs:

1. **Dashboard** — overview metrics, recent shipments, recommended combinations, safety alerts, cost & capacity charts.
2. **Trucks on the Map** — interactive fleet map with status filters, search and truck detail panel.
3. **Available Loads** — searchable/filterable shipment table with an Add Shipment form (validated) and a "Generate samples" button.
4. **Combine Loads** — consolidation group cards with a detail drawer and a "Run consolidation" button (backend-driven).
5. **Load Safety Check** — preliminary cargo compatibility screening with compatibility matrices. Clearly labelled as not replacing official dangerous-goods review.
6. **Find a Truck** — truck recommendations per group, best-match highlight, comparison table and Assign Truck action with confirmation/failure feedback.
7. **Return Loads** — reverse-load matching for a selected truck, with safety screening and matching scores.
8. **Transport Cost** — individual vs. shared cost comparison, per-business allocation table and charts. All values are estimates.
9. **Reports & Savings** — performance analytics with date filters, trend charts and KPIs.

---

## Backend Integration

The frontend talks to the backend through a central API service layer in `src/api/service.ts`. Every function maps to an expected endpoint:

| Function | Method & Endpoint |
| --- | --- |
| `getDashboard()` | `GET /dashboard` |
| `getTrucks()` | `GET /trucks` |
| `getTruckMatches(groupId)` | `GET /trucks/matches?group_id=` |
| `getShipments()` | `GET /shipments` |
| `createShipment(payload)` | `POST /shipments` |
| `generateSimulation(count)` | `POST /simulation/generate` |
| `runConsolidation()` | `POST /consolidation/run` |
| `getConsolidationGroups()` | `GET /consolidation/groups` |
| `checkSafety(groupId)` | `POST /safety/check` |
| `assignTruck(truckId, groupId)` | `POST /assignments` |
| `searchReturnLoads(truckId)` | `POST /return-loads/search` |
| `getCostBreakdown(groupId)` | `GET /costs/{group_id}` |
| `getAnalytics()` | `GET /analytics` |

### Mock mode vs. live mode

- **Mock mode** (`VITE_USE_MOCK=true`): all functions return simulated data from `src/mock/data.ts` after a short delay so loading states are exercised. Mutations (create shipment, assign truck, generate samples) update an in-memory store so they persist across page navigations during a session.
- **Live mode** (`VITE_USE_MOCK=false`): functions call the real backend via axios. If a request fails, the UI shows an error state with a Retry button — it never pretends a failed request succeeded.

The top bar shows a **Mock mode** / **Live API** badge so it is always clear which source is active.

### Connecting the backend

1. Start the FastAPI backend (developed separately) so it serves `http://localhost:8000/api/v1`.
2. Set `VITE_USE_MOCK=false` in `frontend/.env`.
3. Ensure the backend responses match the TypeScript types in `src/types/index.ts`.
4. Restart the dev server. The UI will switch to live data automatically.

---

## Design Notes

- Muted launch-screen palette: dusk navy headers, terracotta actions, plum and gold accents on warm neutrals; sage green for savings and success. Colours are set in `tailwind.config.js` and `src/lib/theme.ts`.
- Responsive layout from mobile to desktop, with a collapsible sidebar and a mobile drawer.
- Rounded cards with subtle borders and consistent 8px-based spacing.
- Loading, error, empty and retry states on every data-driven page.
- All simulated values are clearly flagged with a "Simulated demo data" banner.

---

## Notes

- This is a hackathon prototype. Cost and safety values are estimates and must not replace official dangerous-goods regulations or qualified transport safety review.
- The frontend is ready to connect to the independently developed backend without rebuilding the UI.
