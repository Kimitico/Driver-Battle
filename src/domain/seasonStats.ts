import type {
  ComparisonConfig,
  NullableMetric,
  QualifyingEntry,
  SeasonDataset,
  SeasonStats,
} from '@/types';
import { DEFAULT_COMPARISON_CONFIG } from '@/domain/config';
import { isClassifiedFinish, isExcludedFromParticipation } from '@/utils/status';

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function isQualifyingDisqualified(entry: QualifyingEntry): boolean {
  if (entry.isDisqualified === true) return true;
  return Boolean(entry.statusNote?.toLowerCase().includes('disqualif'));
}

/**
 * Calculates season-scoped statistics for a single driver.
 * Preserves null for unavailable metrics rather than silently substituting 0.
 */
export function calculateSeasonStats(
  dataset: SeasonDataset,
  driverId: string,
  config: ComparisonConfig = DEFAULT_COMPARISON_CONFIG
): SeasonStats {
  const completedRaces = dataset.weekends.filter((w) => w.raceCompleted);
  const completedQualifying = dataset.weekends.filter((w) => w.qualifyingCompleted);

  let starts = 0;
  let classifiedFinishes = 0;
  let dnfs = 0;
  let winsCount = 0;
  let podiumsCount = 0;

  let gpPointsSum = 0;
  let gpPointsMissing = false;

  let sprintPointsSum = 0;
  let sprintPointsSawAnyNumeric = false;
  let sprintPointsMissingOnSprintRound = false;

  let fastestLapsCount = 0;
  let fastestLapMissing = false;

  const classifiedPositions: number[] = [];

  for (const weekend of completedRaces) {
    const entry = weekend.race.find((r) => r.driverId === driverId);
    if (!entry) continue;

    if (!isExcludedFromParticipation(entry.status)) {
      starts += 1;
    }

    if (entry.status === 'dnf') {
      dnfs += 1;
    }

    if (isClassifiedFinish(entry.status)) {
      classifiedFinishes += 1;
      if (entry.finishPosition !== null && Number.isFinite(entry.finishPosition)) {
        classifiedPositions.push(entry.finishPosition);
      }
    }

    // Disqualified results never count toward GP wins or podiums
    if (entry.status !== 'dsq' && entry.finishPosition !== null) {
      if (entry.finishPosition === 1) winsCount += 1;
      if (entry.finishPosition >= 1 && entry.finishPosition <= 3) podiumsCount += 1;
    }

    // Points accounting (never silently coerce missing points to 0)
    if (!isExcludedFromParticipation(entry.status)) {
      if (entry.points === null || !Number.isFinite(entry.points)) {
        gpPointsMissing = true;
      } else {
        gpPointsSum += entry.points;
      }
    }

    if (weekend.hasSprint && dataset.capabilities.hasSprintPoints) {
      if (entry.sprintPoints !== null && Number.isFinite(entry.sprintPoints)) {
        sprintPointsSum += entry.sprintPoints;
        sprintPointsSawAnyNumeric = true;
      } else if (!isExcludedFromParticipation(entry.status)) {
        sprintPointsMissingOnSprintRound = true;
      }
    }

    // Fastest laps (only counted if dataset declares fastest-lap capability)
    if (dataset.capabilities.hasFastestLaps && !isExcludedFromParticipation(entry.status)) {
      if (entry.hasFastestLap === null) {
        fastestLapMissing = true;
      } else if (entry.hasFastestLap === true) {
        fastestLapsCount += 1;
      }
    }
  }

  // Grand Prix Qualifying stats.
  // Pole position rule (consistent across all seasons):
  // - Sprint Shootout results are never included (only weekend.qualifying is read).
  // - `race.gridPosition` is NEVER used to infer poles.
  // - If an explicit verified `weekend.officialPoleDriverId` override is supplied by
  //   the official corrections layer, that driver is credited with the GP pole.
  // - Otherwise, non-disqualified qualifying `classificationPosition === 1` determines pole.
  let polesCount = 0;
  let polesMissing = false;
  const validQualiPositions: number[] = [];

  if (dataset.capabilities.hasQualifying && completedQualifying.length > 0) {
    for (const weekend of completedQualifying) {
      const qEntry = weekend.qualifying.find((q) => q.driverId === driverId);

      if (weekend.officialPoleDriverId) {
        if (weekend.officialPoleDriverId === driverId) {
          polesCount += 1;
        }
      }

      if (!qEntry || !qEntry.participated) continue;
      if (isQualifyingDisqualified(qEntry)) continue;

      if (qEntry.classificationPosition === null || !Number.isFinite(qEntry.classificationPosition)) {
        if (!weekend.officialPoleDriverId) {
          polesMissing = true;
        }
        continue;
      }

      validQualiPositions.push(qEntry.classificationPosition);
      if (!weekend.officialPoleDriverId && qEntry.classificationPosition === 1) {
        polesCount += 1;
      }
    }
  }

  const hasRaceData = completedRaces.length > 0;
  const hasQualiData = dataset.capabilities.hasQualifying && completedQualifying.length > 0;

  const gpPoints: NullableMetric = !hasRaceData || gpPointsMissing ? null : roundTo(gpPointsSum, 2);

  let sprintPoints: NullableMetric = null;
  if (dataset.capabilities.hasSprintPoints) {
    if (sprintPointsMissingOnSprintRound) {
      sprintPoints = null;
    } else if (sprintPointsSawAnyNumeric || starts > 0) {
      sprintPoints = roundTo(sprintPointsSum, 2);
    }
  }

  let totalPoints: NullableMetric = null;
  if (gpPoints !== null) {
    if (config.includeSprintPoints && dataset.capabilities.hasSprintPoints) {
      totalPoints = sprintPoints !== null ? roundTo(gpPoints + sprintPoints, 2) : null;
    } else {
      totalPoints = gpPoints;
    }
  }

  const wins: NullableMetric = hasRaceData ? winsCount : null;
  const podiums: NullableMetric = hasRaceData ? podiumsCount : null;
  const poles: NullableMetric = !hasQualiData || polesMissing ? null : polesCount;
  const fastestLaps: NullableMetric =
    !dataset.capabilities.hasFastestLaps || !hasRaceData || fastestLapMissing
      ? null
      : fastestLapsCount;

  const avgFinishPosition: NullableMetric =
    classifiedPositions.length > 0
      ? roundTo(classifiedPositions.reduce((a, b) => a + b, 0) / classifiedPositions.length, 2)
      : null;

  const bestFinish: NullableMetric =
    classifiedPositions.length > 0 ? Math.min(...classifiedPositions) : null;

  const avgQualifyingPosition: NullableMetric =
    validQualiPositions.length > 0
      ? roundTo(validQualiPositions.reduce((a, b) => a + b, 0) / validQualiPositions.length, 2)
      : null;

  // Reconcile against official standings when available (only meaningful when sprint points included)
  const standing = dataset.capabilities.hasStandings
    ? dataset.standings.find((s) => s.driverId === driverId)
    : undefined;

  const officialPoints =
    standing?.officialPoints !== undefined && standing.officialPoints !== null
      ? roundTo(standing.officialPoints, 2)
      : null;

  let delta: NullableMetric = null;
  let matched: boolean | null = null;
  if (officialPoints !== null && totalPoints !== null && config.includeSprintPoints) {
    delta = roundTo(totalPoints - officialPoints, 2);
    matched = Math.abs(delta) < 0.001;
  }

  return {
    scope: 'season',
    season: dataset.season,
    driverId,
    points: totalPoints,
    gpPoints,
    sprintPoints,
    wins,
    podiums,
    poles,
    fastestLaps,
    starts,
    classifiedFinishes,
    dnfs,
    avgFinishPosition,
    avgQualifyingPosition,
    bestFinish,
    standingsCheck: {
      officialPoints,
      delta,
      matched,
    },
  };
}
