# Driver Battle

A Formula 1 head-to-head driver comparison and season analytics web application built with a strict **Formula 1 Red / Carbon Black** visual identity.

## Tech Stack

- **React 18** + **TypeScript 5.9** (strict mode)
- **Vite 6**
- **Tailwind CSS 3.4**
- **Recharts 3**
- **Vitest 5** + **jsdom 31** + **Testing Library**

## Getting Started

```bash
npm install
npm run dev
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and build production bundle (`dist/`) |
| `npm run preview` | Preview the built production app locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit & component tests |
| `npm run fetch:seasons` | Fetch & normalize 2024 and 2025 static snapshots from Jolpica F1 |
| `npm run fetch:season -- <year>` | Fetch & normalize a single season snapshot |

## Data Source & Attribution

Historical season snapshots (`src/data/snapshots/2024.json`, `2025.json`) are generated offline from the **Jolpica F1 API** (community-maintained, unofficial Ergast-compatible source, licensed **CC BY-NC-SA 4.0**). The browser consumes only these local snapshots — no live API calls are made at runtime in the MVP.

See [DATA_ATTRIBUTION.md](./DATA_ATTRIBUTION.md) for full attribution, license details, methodology, and known limitations.

## MVP Scope

- Season & driver selection (2024 & 2025 snapshots)
- Driver profile cards
- Five core season metrics (points, wins, podiums, pole positions, fastest laps)
- Qualifying & Race head-to-head comparisons with transparent round audit table
- Two interactive comparison charts (Recharts)
- Final category winner summary

Deferred from MVP: OpenF1 telemetry, live browser API requests, authentication, backend/database, career statistics, and advanced caching.

## Project Structure

- `scripts/fetch-season.mjs` — offline Jolpica snapshot fetcher & normalizer
- `src/types/` — TypeScript contracts (`provenance`, `f1`, `dataset`)
- `src/data/` — `F1DataProvider`, snapshot & demo providers, validation, local JSON snapshots
- `src/utils/` — status classification, lap-time parsing, shared helpers
- `src/components/ui/` — reusable F1-themed UI primitives
