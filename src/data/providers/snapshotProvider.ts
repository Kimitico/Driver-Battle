import type { SeasonDataset, SeasonOption } from '@/types';
import type { F1DataProvider } from '@/data/provider';
import snapshot2024 from '@/data/snapshots/2024.json';
import snapshot2025 from '@/data/snapshots/2025.json';

const SNAPSHOTS: Record<number, SeasonDataset> = {
  2024: snapshot2024 as SeasonDataset,
  2025: snapshot2025 as SeasonDataset,
};

/**
 * Local static snapshot provider.
 * Consumes pre-fetched, normalized Jolpica JSON snapshots bundled with the app.
 * Performs zero live API requests from the browser.
 */
export const snapshotProvider: F1DataProvider = {
  id: 'jolpica-static-snapshot',
  name: 'Jolpica F1 Static Snapshots',

  async getAvailableSeasons(): Promise<SeasonOption[]> {
    return Object.values(SNAPSHOTS)
      .sort((a, b) => b.season - a.season)
      .map((ds) => ({
        season: ds.season,
        label: `${ds.season} Season`,
        verificationStatus: ds.meta.verificationStatus,
        roundCount: ds.weekends.length,
      }));
  },

  async getSeasonDataset(season: number): Promise<SeasonDataset> {
    const dataset = SNAPSHOTS[season];
    if (!dataset) {
      throw new Error(`No local snapshot available for season ${season}.`);
    }
    return dataset;
  },
};
