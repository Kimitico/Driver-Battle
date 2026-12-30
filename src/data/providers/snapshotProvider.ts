import type { SeasonDataset, SeasonOption } from '@/types';
import { applyOfficialCorrections } from '@/data/corrections';
import type { F1DataProvider } from '@/data/provider';
import { validateSeasonDataset } from '@/data/validation';

interface SnapshotManifestEntry extends SeasonOption {
  load: () => Promise<{ default: unknown }>;
}

const SNAPSHOT_MANIFEST: readonly SnapshotManifestEntry[] = [
  {
    season: 2025,
    label: '2025 Season',
    verificationStatus: 'source-backed',
    roundCount: 24,
    load: () => import('@/data/snapshots/2025.json'),
  },
  {
    season: 2024,
    label: '2024 Season',
    verificationStatus: 'source-backed',
    roundCount: 24,
    load: () => import('@/data/snapshots/2024.json'),
  },
];

const datasetCache = new Map<number, SeasonDataset>();

/**
 * Local static snapshot provider with per-season lazy loading.
 * Consumes pre-fetched, normalized Jolpica JSON snapshots bundled as split
 * chunks, validates them at runtime, and applies verified official Formula 1
 * corrections without mutating the underlying snapshot files.
 */
export const snapshotProvider: F1DataProvider = {
  id: 'jolpica-static-snapshot',
  name: 'Jolpica F1 Static Snapshots',

  async getAvailableSeasons(): Promise<SeasonOption[]> {
    return SNAPSHOT_MANIFEST.map(({ season, label, verificationStatus, roundCount }) => ({
      season,
      label,
      verificationStatus,
      roundCount,
    })).sort((a, b) => b.season - a.season);
  },

  async getSeasonDataset(season: number): Promise<SeasonDataset> {
    const cached = datasetCache.get(season);
    if (cached) return cached;

    const entry = SNAPSHOT_MANIFEST.find((item) => item.season === season);
    if (!entry) {
      throw new Error(`No local snapshot available for season ${season}.`);
    }

    const mod = await entry.load();
    const raw: unknown = mod.default;

    const validation = validateSeasonDataset(raw);
    if (!validation.valid) {
      throw new Error(
        `Invalid snapshot dataset for season ${season}: ${validation.errors.join('; ')}`
      );
    }

    const corrected = applyOfficialCorrections(raw as SeasonDataset);
    datasetCache.set(season, corrected);
    return corrected;
  },
};
