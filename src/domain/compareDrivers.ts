import type {
  ComparisonConfig,
  DriverComparisonResult,
  SeasonDataset,
} from '@/types';
import { DEFAULT_COMPARISON_CONFIG } from '@/domain/config';
import { calculateSeasonStats } from '@/domain/seasonStats';
import { calculateQualifyingH2H } from '@/domain/qualifyingH2H';
import { calculateRaceH2H } from '@/domain/raceH2H';
import {
  buildPointsProgression,
  buildQualifyingPositionSeries,
  buildRacePositionSeries,
} from '@/domain/chartSeries';
import { buildVerdictSummary } from '@/domain/summary';

export class ComparisonInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ComparisonInputError';
  }
}

/**
 * Top-level pure orchestrator transforming a normalized SeasonDataset
 * and two driver IDs into a complete DriverComparisonResult.
 */
export function compareDrivers(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string,
  configOverrides?: Partial<ComparisonConfig>
): DriverComparisonResult {
  if (!dataset || !Array.isArray(dataset.drivers) || !Array.isArray(dataset.weekends)) {
    throw new ComparisonInputError('Invalid SeasonDataset provided to compareDrivers.');
  }

  const normalizedA = driverAId.trim();
  const normalizedB = driverBId.trim();

  if (!normalizedA || !normalizedB) {
    throw new ComparisonInputError('Both driverAId and driverBId must be non-empty.');
  }

  if (normalizedA === normalizedB) {
    throw new ComparisonInputError(
      `Cannot compare a driver against themselves (${normalizedA}).`
    );
  }

  const driverA = dataset.drivers.find((d) => d.driver.id === normalizedA);
  if (!driverA) {
    throw new ComparisonInputError(
      `Driver "${normalizedA}" did not participate in the ${dataset.season} season dataset.`
    );
  }

  const driverB = dataset.drivers.find((d) => d.driver.id === normalizedB);
  if (!driverB) {
    throw new ComparisonInputError(
      `Driver "${normalizedB}" did not participate in the ${dataset.season} season dataset.`
    );
  }

  const config: ComparisonConfig = {
    ...DEFAULT_COMPARISON_CONFIG,
    ...configOverrides,
  };

  const statsA = calculateSeasonStats(dataset, normalizedA, config);
  const statsB = calculateSeasonStats(dataset, normalizedB, config);
  const qualifyingH2H = calculateQualifyingH2H(dataset, normalizedA, normalizedB);
  const raceH2H = calculateRaceH2H(dataset, normalizedA, normalizedB);
  const summary = buildVerdictSummary(statsA, statsB, qualifyingH2H, raceH2H);

  return {
    season: dataset.season,
    meta: dataset.meta,
    config,
    driverA,
    driverB,
    statsA,
    statsB,
    qualifyingH2H,
    raceH2H,
    summary,
    charts: {
      pointsProgression: buildPointsProgression(dataset, normalizedA, normalizedB, config),
      racePositions: buildRacePositionSeries(dataset, normalizedA, normalizedB),
      qualifyingPositions: buildQualifyingPositionSeries(dataset, normalizedA, normalizedB),
    },
  };
}
