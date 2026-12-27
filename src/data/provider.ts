import type { SeasonDataset, SeasonOption } from '@/types';

/**
 * Contract for any Formula 1 season data source.
 * Keeps domain logic and UI independent from third-party API schemas.
 */
export interface F1DataProvider {
  readonly id: string;
  readonly name: string;
  getAvailableSeasons(): Promise<SeasonOption[]>;
  getSeasonDataset(season: number): Promise<SeasonDataset>;
}
