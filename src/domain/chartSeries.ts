import type {
  ComparisonConfig,
  NullableMetric,
  PointsProgressionPoint,
  RaceEntry,
  RaceWeekend,
  RoundPositionPoint,
  SeasonDataset,
} from '@/types';
import { DEFAULT_COMPARISON_CONFIG } from '@/domain/config';
import { isQualifyingDisqualified } from '@/domain/seasonStats';
import { isClassifiedFinish, isExcludedFromParticipation } from '@/utils/status';

function sortWeekendsChronologically(weekends: RaceWeekend[]): RaceWeekend[] {
  return [...weekends].sort((a, b) => a.round - b.round);
}

function getRoundPoints(
  entry: RaceEntry | undefined,
  weekend: RaceWeekend,
  dataset: SeasonDataset,
  config: ComparisonConfig
): { value: NullableMetric; missingData: boolean } {
  if (!weekend.raceCompleted) return { value: null, missingData: false };
  if (!entry) return { value: null, missingData: false };

  const includeSprint =
    config.includeSprintPoints && weekend.hasSprint && dataset.capabilities.hasSprintPoints;

  if (isExcludedFromParticipation(entry.status)) {
    // Preserve sprint points if the driver scored in the Sprint Race before a GP DNS/WD/DNQ.
    if (includeSprint && entry.sprintPoints !== null && Number.isFinite(entry.sprintPoints)) {
      return { value: entry.sprintPoints, missingData: false };
    }
    return { value: null, missingData: false };
  }

  if (entry.points === null || !Number.isFinite(entry.points)) {
    return { value: null, missingData: true };
  }

  let total = entry.points;
  if (includeSprint) {
    if (entry.sprintPoints === null || !Number.isFinite(entry.sprintPoints)) {
      return { value: null, missingData: true };
    }
    total += entry.sprintPoints;
  }

  return { value: total, missingData: false };
}

/**
 * Cumulative championship points progression by round.
 *
 * Rules:
 * - Participated with explicit `points: 0` (including DNF/DSQ with 0 awarded points):
 *   cumulative total stays unchanged (never becomes `null` and does not break the line).
 * - Genuinely missing `points: null` (or missing `sprintPoints: null` on an included sprint
 *   weekend) for a started race: marks `missingData` and emits `null` from that round onward
 *   so missing data is never silently treated as `0`.
 * - Absent, DNS, WD, DNQ, or no race entry (or uncompleted race): emits `null` for that round
 *   without interpolating or altering the running cumulative total when the driver returns.
 */
export function buildPointsProgression(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string,
  config: ComparisonConfig = DEFAULT_COMPARISON_CONFIG
): PointsProgressionPoint[] {
  const sorted = sortWeekendsChronologically(dataset.weekends);

  let cumulativeA = 0;
  let cumulativeB = 0;
  let brokenA = false;
  let brokenB = false;

  return sorted.map((weekend) => {
    const entryA = weekend.race.find((r) => r.driverId === driverAId);
    const entryB = weekend.race.find((r) => r.driverId === driverBId);

    const resA = getRoundPoints(entryA, weekend, dataset, config);
    const resB = getRoundPoints(entryB, weekend, dataset, config);

    if (resA.missingData) brokenA = true;
    if (resB.missingData) brokenB = true;

    let driverAPoints: NullableMetric = null;
    if (!brokenA && resA.value !== null) {
      cumulativeA = Math.round((cumulativeA + resA.value) * 100) / 100;
      driverAPoints = cumulativeA;
    }

    let driverBPoints: NullableMetric = null;
    if (!brokenB && resB.value !== null) {
      cumulativeB = Math.round((cumulativeB + resB.value) * 100) / 100;
      driverBPoints = cumulativeB;
    }

    return {
      round: weekend.round,
      raceName: weekend.raceName,
      date: weekend.date,
      driverAPoints,
      driverBPoints,
    };
  });
}

/**
 * Classified race finishing position per round (null for DNF, DSQ, DNS, WD, absent).
 */
export function buildRacePositionSeries(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string
): RoundPositionPoint[] {
  const sorted = sortWeekendsChronologically(dataset.weekends);

  return sorted.map((weekend) => {
    if (!weekend.raceCompleted) {
      return {
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        driverAPosition: null,
        driverBPosition: null,
      };
    }

    const entryA = weekend.race.find((r) => r.driverId === driverAId);
    const entryB = weekend.race.find((r) => r.driverId === driverBId);

    const posA =
      entryA && isClassifiedFinish(entryA.status) && entryA.finishPosition !== null
        ? entryA.finishPosition
        : null;
    const posB =
      entryB && isClassifiedFinish(entryB.status) && entryB.finishPosition !== null
        ? entryB.finishPosition
        : null;

    return {
      round: weekend.round,
      raceName: weekend.raceName,
      date: weekend.date,
      driverAPosition: posA,
      driverBPosition: posB,
    };
  });
}

/**
 * Qualifying classification position per round (null when absent, DSQ, or missing).
 */
export function buildQualifyingPositionSeries(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string
): RoundPositionPoint[] {
  const sorted = sortWeekendsChronologically(dataset.weekends);

  return sorted.map((weekend) => {
    if (!dataset.capabilities.hasQualifying || !weekend.qualifyingCompleted) {
      return {
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        driverAPosition: null,
        driverBPosition: null,
      };
    }

    const entryA = weekend.qualifying.find((q) => q.driverId === driverAId);
    const entryB = weekend.qualifying.find((q) => q.driverId === driverBId);

    const posA =
      entryA && entryA.participated && !isQualifyingDisqualified(entryA)
        ? entryA.classificationPosition
        : null;
    const posB =
      entryB && entryB.participated && !isQualifyingDisqualified(entryB)
        ? entryB.classificationPosition
        : null;

    return {
      round: weekend.round,
      raceName: weekend.raceName,
      date: weekend.date,
      driverAPosition: posA,
      driverBPosition: posB,
    };
  });
}
