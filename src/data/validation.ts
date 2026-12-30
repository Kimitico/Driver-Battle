import type { SeasonDataset } from '@/types';

export interface DatasetValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const VALID_PROVENANCE = new Set(['source-backed', 'partial', 'demo']);

/**
 * Runtime sanity validator for normalized SeasonDataset payloads.
 * Rejects structurally invalid data without silently repairing it.
 * Preserves valid zero values and nullable fields.
 * Duplicate qualifying positions are emitted as warnings (never errors)
 * so legitimate ties are not rejected while upstream anomalies stay visible.
 */
export function validateSeasonDataset(input: unknown): DatasetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input || typeof input !== 'object') {
    return {
      valid: false,
      errors: ['Dataset payload must be a non-null object.'],
      warnings,
    };
  }

  const dataset = input as Partial<SeasonDataset>;

  if (!Number.isInteger(dataset.season) || (dataset.season as number) < 1950) {
    errors.push(`Invalid season year: ${String(dataset.season)}`);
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

  if (!dataset.capabilities || typeof dataset.capabilities !== 'object') {
    errors.push('Missing or invalid capabilities object');
  }

  if (!Array.isArray(dataset.weekends)) {
    errors.push('Missing or invalid weekends array');
  }

  if (!Array.isArray(dataset.drivers)) {
    errors.push('Missing or invalid drivers array');
  }

  if (!Array.isArray(dataset.standings)) {
    errors.push('Missing or invalid standings array');
  }

  if (errors.length > 0 && (!Array.isArray(dataset.weekends) || !Array.isArray(dataset.drivers))) {
    return { valid: false, errors, warnings };
  }

  const seenRounds = new Set<number>();
  for (const weekend of dataset.weekends ?? []) {
    if (!weekend || typeof weekend !== 'object' || !Number.isInteger(weekend.round) || weekend.round <= 0) {
      errors.push(`Invalid weekend entry or round number: ${String(weekend?.round)}`);
      continue;
    }

    if (seenRounds.has(weekend.round)) {
      errors.push(`Duplicate round detected: Round ${weekend.round}`);
    }
    seenRounds.add(weekend.round);

    if (!Array.isArray(weekend.qualifying)) {
      errors.push(`Invalid qualifying array at round ${weekend.round}`);
    } else {
      const qualiByPos = new Map<number, string[]>();
      for (const q of weekend.qualifying) {
        if (!q || typeof q !== 'object' || !q.driverId) {
          errors.push(`Invalid qualifying entry at round ${weekend.round}`);
          continue;
        }
        if (q.classificationPosition !== null && !Number.isFinite(q.classificationPosition)) {
          errors.push(`Invalid qualifying classificationPosition at round ${weekend.round} (${q.driverId})`);
        }
        if (q.bestTimeMs !== null && (!Number.isFinite(q.bestTimeMs) || q.bestTimeMs <= 0)) {
          errors.push(`Invalid qualifying bestTimeMs at round ${weekend.round} (${q.driverId})`);
        }
        if (q.classificationPosition !== null && Number.isFinite(q.classificationPosition)) {
          const list = qualiByPos.get(q.classificationPosition) ?? [];
          list.push(q.driverId);
          qualiByPos.set(q.classificationPosition, list);
        }
      }

      for (const [pos, driverIds] of qualiByPos.entries()) {
        if (driverIds.length > 1) {
          warnings.push(
            `Duplicate qualifying position P${pos} at round ${weekend.round} (${driverIds.join(', ')}) — may indicate a legitimate tie or an unflagged disqualification.`
          );
        }
      }
    }

    if (!Array.isArray(weekend.race)) {
      errors.push(`Invalid race array at round ${weekend.round}`);
    } else {
      for (const r of weekend.race) {
        if (!r || typeof r !== 'object' || !r.driverId) {
          errors.push(`Invalid race entry at round ${weekend.round}`);
          continue;
        }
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
  }

  const seenDrivers = new Set<string>();
  for (const profile of dataset.drivers ?? []) {
    if (!profile?.driver?.id) {
      errors.push('Driver profile missing driver.id');
    } else if (seenDrivers.has(profile.driver.id)) {
      errors.push(`Duplicate driver profile: ${profile.driver.id}`);
    } else {
      seenDrivers.add(profile.driver.id);
    }
  }

  if (dataset.reconciliation && dataset.reconciliation.mismatches.length > 0) {
    warnings.push(
      `${dataset.reconciliation.mismatches.length} driver(s) differ from official standings points.`
    );
  }

  if (dataset.capabilities && !dataset.capabilities.hasFastestLaps) {
    warnings.push('Dataset does not have full fastest-lap coverage.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
