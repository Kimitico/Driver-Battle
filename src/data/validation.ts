import type { SeasonDataset } from '@/types';

export interface DatasetValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const VALID_PROVENANCE = new Set(['source-backed', 'partial', 'demo']);

/**
 * Runtime sanity validator for normalized SeasonDataset payloads.
 * Ensures provenance metadata, unique round numbers, and non-NaN metrics.
 */
export function validateSeasonDataset(dataset: SeasonDataset): DatasetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isInteger(dataset.season) || dataset.season < 1950) {
    errors.push(`Invalid season year: ${dataset.season}`);
  }

  if (!dataset.meta || !VALID_PROVENANCE.has(dataset.meta.verificationStatus)) {
    errors.push(`Invalid verificationStatus: ${String(dataset.meta?.verificationStatus)}`);
  }

  if (!dataset.meta?.providerName?.trim()) {
    errors.push('Missing meta.providerName');
  }

  if (!dataset.meta?.fetchedAt || Number.isNaN(Date.parse(dataset.meta.fetchedAt))) {
    errors.push('Missing or invalid meta.fetchedAt ISO timestamp');
  }

  const seenRounds = new Set<number>();
  for (const weekend of dataset.weekends) {
    if (seenRounds.has(weekend.round)) {
      errors.push(`Duplicate round detected: Round ${weekend.round}`);
    }
    seenRounds.add(weekend.round);

    for (const q of weekend.qualifying) {
      if (q.classificationPosition !== null && !Number.isFinite(q.classificationPosition)) {
        errors.push(`Invalid qualifying classificationPosition at round ${weekend.round} (${q.driverId})`);
      }
      if (q.bestTimeMs !== null && (!Number.isFinite(q.bestTimeMs) || q.bestTimeMs <= 0)) {
        errors.push(`Invalid qualifying bestTimeMs at round ${weekend.round} (${q.driverId})`);
      }
    }

    for (const r of weekend.race) {
      if (r.points !== null && !Number.isFinite(r.points)) {
        errors.push(`Invalid race points at round ${weekend.round} (${r.driverId})`);
      }
      if (r.sprintPoints !== null && !Number.isFinite(r.sprintPoints)) {
        errors.push(`Invalid sprintPoints at round ${weekend.round} (${r.driverId})`);
      }
      if (r.positionOrder !== null && !Number.isFinite(r.positionOrder)) {
        errors.push(`Invalid positionOrder at round ${weekend.round} (${r.driverId})`);
      }
    }
  }

  const seenDrivers = new Set<string>();
  for (const profile of dataset.drivers) {
    if (!profile.driver.id) {
      errors.push('Driver profile missing driver.id');
    } else if (seenDrivers.has(profile.driver.id)) {
      errors.push(`Duplicate driver profile: ${profile.driver.id}`);
    }
    seenDrivers.add(profile.driver.id);
  }

  if (dataset.reconciliation && dataset.reconciliation.mismatches.length > 0) {
    warnings.push(
      `${dataset.reconciliation.mismatches.length} driver(s) differ from official standings points.`
    );
  }

  if (!dataset.capabilities.hasFastestLaps) {
    warnings.push('Dataset does not have full fastest-lap coverage.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
