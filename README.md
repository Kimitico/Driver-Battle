# Driver Battle

A Formula 1 head-to-head driver comparison and season analytics web application built with a strict **Formula 1 Red / Carbon Black** visual identity.

**Repository:** [https://github.com/Kimitico/Driver-Battle](https://github.com/Kimitico/Driver-Battle)
**Planned GitHub Pages URL:** `https://kimitico.github.io/Driver-Battle/` *(requires enabling Pages in repository settings — see [GitHub Pages Deployment](#github-pages-deployment) below)*

---

## Features

- **Season & Driver Selection:** Compare any two drivers from the 2024 or 2025 Formula 1 static snapshots with URL query-parameter synchronization (`?season=2025&a=norris&b=max_verstappen`), driver swapping, and graceful recovery from invalid URL params.
- **Driver Profile Cards:** Historical season-specific car numbers (e.g., Norris `#4`, Verstappen `#1` in 2025), team badges, nationality, and rounds entered.
- **Category Winner Summary:** Visual 7-category verdict breakdown (`Points`, `Wins`, `Podiums`, `Poles`, `Fastest Laps`, `Qualifying H2H`, `Race H2H`) with proportional score bar, excluded unavailable categories, and explicit overlap disclaimer.
- **Core Season Statistics:** Symmetrical comparison bars for Championship Points (GP + Sprint), Grand Prix Wins, Podiums, Official Pole Positions, and Fastest Laps — keeping genuine zeros distinct from genuinely unavailable (`N/A`) values.
- **Qualifying & Race Head-to-Head:** Strict shared-session comparisons handling classified retirements, double DNFs, DNS/WD exclusions, and single/double disqualifications. Displays an explicit `No Comparable Rounds` state when drivers share zero eligible sessions.
- **Interactive Telemetry Charts (Lazy-Loaded Recharts):**
  - Cumulative **Points Progression** chart (preserving Sprint points even on GP DNS/WD weekends and preserving `null` gaps).
  - **Position Comparison** chart with **Race / Qualifying** switch and reversed Y-axis (`P1` at top).
  - Only the active chart tab is mounted, with labeled axes, custom F1 tooltips, and accessible text summaries.
- **Round-by-Round Audit Table:** Filterable Race / Qualifying transparency table (`All`, `Included`, `Excluded`, `Ties`) using driver codes in explanations and horizontal scroll support on mobile.
- **Reliability & Performance:** Per-season dynamic snapshot loading, lazy-loaded Recharts chunk, runtime dataset validation (`validateSeasonDataset`), React `ErrorBoundary`, and offline official Formula 1 correction layer.

---

## Tech Stack

- **React 18** + **TypeScript 5.7** (strict mode)
- **Vite 6** (dynamic code splitting + GitHub Pages project base path)
- **Tailwind CSS 3.4** (custom F1 red/carbon-black design tokens)
- **Recharts 3** (lazy-loaded chart chunk)
- **ESLint 9** (`typescript-eslint`, `react-hooks`, `react-refresh`, `jsx-a11y`)
- **Vitest 5** + **jsdom 31** + **Testing Library**
- **Playwright** + **axe-core** (Chromium E2E & WCAG 2.2 AA smoke tests)

---

## Getting Started

```bash
npm install
npm run dev
```

The local development server runs at `http://localhost:5173/`.

### Available npm Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server (`http://localhost:5173/`) |
| `npm run lint` | Run ESLint across TypeScript, React, and JSX accessibility rules |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & component tests |
| `npm run build` | Type-check and build production bundle into `dist/` (base `/Driver-Battle/`) |
| `npm run preview` | Preview the built production app at `http://localhost:4173/Driver-Battle/` |
| `npm run test:e2e` | Run Playwright Chromium E2E and axe-core accessibility tests |
| `npm run fetch:seasons` | Fetch & normalize 2024 and 2025 static snapshots from Jolpica F1 |
| `npm run fetch:season -- <year>` | Fetch & normalize a single season snapshot |

### Installing Playwright Browsers

Before running E2E tests locally for the first time:

```bash
npx playwright install chromium
```

On Linux CI environments, install system dependencies as well:

```bash
npx playwright install --with-deps chromium
```

---

## Data Architecture & Attribution

> **Static Historical Snapshots Only:** Driver Battle does **not** make live Formula 1 API calls from the browser. All data is served from pre-fetched local JSON snapshots under `src/data/snapshots/`.

- **Upstream source:** [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) (community-maintained, unofficial Ergast-compatible source; **not** affiliated with or endorsed by the FIA or Formula 1).
- **License:** **CC BY-NC-SA 4.0** (non-commercial use).
- **Official Corrections Layer:** Raw snapshot files (`src/data/snapshots/2024.json`, `2025.json`) remain unmodified. Seven verified 2024–2025 qualifying disqualifications and two verified 2024 official Grand Prix pole-position attributions (Belgium R14, Qatar R23) are stored separately under `src/data/corrections/` with official `formula1.com` source URLs and applied immutably at load time.
- **Runtime Validation:** `snapshotProvider` validates every lazily loaded snapshot via `validateSeasonDataset` before applying corrections. Duplicate qualifying positions emit warnings (preserving legitimate ties) rather than failing validation.

See [DATA_ATTRIBUTION.md](./DATA_ATTRIBUTION.md) for full attribution, license details, endpoints, and data limitations.

---

## Repository Structure

```text
.github/workflows/
  ci.yml                  # PR and main-branch CI (lint, typecheck, test, build, E2E)
  deploy-pages.yml        # Build, verify, and deploy dist/ to GitHub Pages
e2e/
  driver-battle.spec.ts   # Playwright Chromium E2E & axe-core accessibility tests
scripts/
  fetch-season.mjs        # Offline Jolpica F1 snapshot generator
src/
  components/
    charts/               # Lazy-loaded Recharts components (Points, Positions, Tooltip)
    driver/               # DriverAvatar and DriverProfileCard
    layout/               # Header, ControlBar, DataProvenanceBar
    stats/                # VerdictSummaryPanel, SeasonStatsPanel, HeadToHeadPanel, RoundAuditTable
    ui/                   # Reusable F1-themed UI primitives (Badge, Card, ErrorBoundary, Select, Tabs, etc.)
  data/
    corrections/          # Source-documented qualifying DSQ and official pole overrides
    providers/            # snapshotProvider (lazy JSON loader) & demoProvider
    snapshots/            # Unmodified 2024.json & 2025.json historical snapshots
    validation.ts         # Runtime SeasonDataset validator
  domain/                 # Pure calculators (seasonStats, qualifyingH2H, raceH2H, chartSeries, summary)
  hooks/                  # useDriverBattle state, recovery, and URL sync
  pages/                  # BattlePage
  test/                   # Vitest setup
  types/                  # TypeScript contracts (f1, dataset, comparison, provenance)
  utils/                  # Formatting, status parsing, URL query state helpers
```

---

## GitHub Pages Deployment

Production builds (`npm run build`) automatically use `base: '/Driver-Battle/'` in `vite.config.ts` so all JS, CSS, lazy season JSON chunks, and lazy chart chunks resolve under `https://kimitico.github.io/Driver-Battle/`. Local development (`npm run dev`) continues to serve at `/`.

### One-Time GitHub Repository Setup

1. Open `https://github.com/Kimitico/Driver-Battle/settings/pages`.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push your verified commit to `main` (or manually run **Actions → Deploy to GitHub Pages → Run workflow**).

---

## Known Limitations

- **No live F1 data:** Season coverage is limited to the bundled 2024 and 2025 historical snapshots.
- **No driver portraits:** Jolpica does not supply official portraits (`photoUrl` is `null`).
- **2025 Miami GP qualifying lap times:** Upstream snapshot data lacks lap times for Round 6; the fetcher script has been updated to label session-wide missing times as incomplete source coverage when snapshots are next regenerated.
- **Recharts jsdom warnings:** During Vitest unit tests, Recharts logs `width(0) and height(0)` to `stderr` because jsdom has no layout engine; real browser rendering is verified by Playwright.
- **Sprint Qualifying excluded:** Only Grand Prix qualifying sessions are included in qualifying H2H comparisons.
