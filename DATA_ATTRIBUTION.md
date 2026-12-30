# Data Attribution & Limitations

## Primary Historical Data Source

Driver Battle consumes pre-fetched, locally stored static JSON snapshots generated from the **Jolpica F1 API** (the open-source, Ergast-compatible community successor):

- **Project**: [Jolpica F1](https://github.com/jolpica/jolpica-f1)
- **Base API Endpoint**: `https://api.jolpi.ca/ergast/f1/`
- **License**: **Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)**
- **Commercial Use**: This data is used for non-commercial purposes only. Contact the Jolpica maintainers directly before any commercial redistribution or resale.

## Unofficial Source Disclaimer

> **Important:** Jolpica F1 is a **community-maintained, unofficial data source**. It is **not** affiliated with, endorsed by, or officially verified by the Fédération Internationale de l'Automobile (FIA), Formula One World Championship Limited, or any Formula 1 team.

Within the application, datasets retrieved from Jolpica are labeled **`source-backed`** (or **`partial`** when coverage is incomplete or reconciliation shows discrepancies) — never "FIA-verified".

## Endpoints Used During Snapshot Generation

Snapshots are fetched **outside the browser** by [scripts/fetch-season.mjs](./scripts/fetch-season.mjs) and committed under `src/data/snapshots/`:

- `/{season}.json` — race schedule & circuit metadata
- `/{season}/results.json` — Grand Prix race classification, status, points, and fastest-lap rankings
- `/{season}/qualifying.json` — Grand Prix qualifying classification (`Q1`, `Q2`, `Q3`)
- `/{season}/sprint.json` — Sprint Race results and sprint points
- `/{season}/driverstandings.json` — official season standings used for points reconciliation

The script follows Jolpica's fair-use policy:
- Sends an explicit `User-Agent` header (`DriverBattle/0.1.0 ...`).
- Uses `limit=100` pagination.
- Throttles requests (`450 ms` minimum spacing, well below 4 req/s).
- Retries HTTP `429` / `5xx` responses with `Retry-After` and exponential backoff.

No live API requests are sent from the user's browser in the MVP.

## Known Data Limitations

1. **No driver portraits**: Jolpica does not host official driver photos; `photoUrl` is intentionally `null`.
2. **Sprint Qualifying excluded from GP Qualifying H2H**: Only Grand Prix qualifying sessions are included in primary qualifying comparisons.
3. **Pole position definition**: Pole positions follow official Formula 1 Grand Prix records (Sprint Shootout excluded; `race.gridPosition` is never used to infer poles). Where the fastest qualifier received a pre-race grid penalty that shifted the official pole record (e.g., 2024 Belgium R14 and 2024 Qatar R23), an explicit override with an official `formula1.com` source URL is applied by `src/data/corrections/`.
4. **Qualifying disqualification corrections**: Seven verified 2024–2025 qualifying disqualifications missing from the upstream Jolpica snapshots (2024 Monaco Hülkenberg & Magnussen, 2024 Zandvoort Albon, 2024 Baku Gasly, 2025 Baku Ocon, 2025 Singapore Albon & Sainz) are applied immutably at load time by `src/data/corrections/` without modifying raw snapshot files or altering race results and championship points.
4. **Fastest lap bonus point rule change**: Bonus points were awarded for top-10 fastest laps through 2024 and discontinued from 2025 onward. Driver Battle relies on official awarded points from the source rather than synthesizing bonus points.
5. **Fastest lap availability**: When a dataset lacks complete fastest-lap rankings (`capabilities.hasFastestLaps === false`), fastest-lap statistics are reported as unavailable (`null` / `—`) rather than `0`.
6. **Classification ordering & DNFs**: Retired drivers who completed enough distance to be officially classified retain a numeric finishing position; `positionOrder` from the source results table is preserved alongside `positionText` and `statusText` so H2H logic does not misclassify retirements.
7. **Demo dataset**: `src/data/providers/demoProvider.ts` contains clearly fictional placeholder entries strictly for unit tests and fallback testing and is always tagged `demo`.

## Regenerating Snapshots

```bash
npm run fetch:seasons
# or a single season:
npm run fetch:season -- 2024
```
