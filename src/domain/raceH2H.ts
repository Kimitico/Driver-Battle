import type { H2HResult, H2HRoundDetail, RaceEntry, SeasonDataset } from '@/types';
import { isClassifiedFinish, isExcludedFromParticipation } from '@/utils/status';

function formatRaceValue(entry: RaceEntry | undefined): string {
  if (!entry || entry.status === 'absent') return 'Absent';
  if (entry.status === 'dns') return 'DNS';
  if (entry.status === 'wd') return 'WD';
  if (entry.status === 'dnq') return 'DNQ';
  if (entry.status === 'dsq') return 'DSQ';
  if (entry.status === 'dnf') {
    return entry.statusText ? `DNF (${entry.statusText})` : 'DNF';
  }
  if (entry.status === 'classified' && entry.finishPosition !== null) {
    return `P${entry.finishPosition} (Classified Ret.)`;
  }
  if (entry.finishPosition !== null) {
    return `P${entry.finishPosition}`;
  }
  return entry.statusText || 'Unknown';
}

function getOfficialOrder(entry: RaceEntry): number | null {
  if (entry.positionOrder !== null && Number.isFinite(entry.positionOrder) && entry.positionOrder > 0) {
    return entry.positionOrder;
  }
  if (entry.finishPosition !== null && Number.isFinite(entry.finishPosition) && entry.finishPosition > 0) {
    return entry.finishPosition;
  }
  return null;
}

/**
 * Computes Grand Prix Race Head-to-Head strictly across races where both
 * drivers started/participated. Uses official `positionOrder` for classified
 * comparisons, excludes DNS/WD/absent/double-DNF/double-DSQ, and ranks
 * non-DSQ participants ahead of a single DSQ.
 */
export function calculateRaceH2H(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string
): H2HResult {
  const sortedWeekends = [...dataset.weekends].sort((a, b) => a.round - b.round);
  const completedRaces = sortedWeekends.filter((w) => w.raceCompleted);

  if (completedRaces.length === 0) {
    return {
      category: 'race',
      driverAWins: 0,
      driverBWins: 0,
      ties: 0,
      sharedRounds: 0,
      excludedRounds: sortedWeekends.length,
      totalSeasonRounds: sortedWeekends.length,
      rounds: [],
      available: false,
      ruleSummary: 'Race results are unavailable for this season dataset.',
    };
  }

  let driverAWins = 0;
  let driverBWins = 0;
  const ties = 0;
  let excludedRounds = 0;
  const rounds: H2HRoundDetail[] = [];

  for (const weekend of sortedWeekends) {
    if (!weekend.raceCompleted) {
      excludedRounds += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: 'N/A',
        driverBValue: 'N/A',
        driverARank: null,
        driverBRank: null,
        reason: 'Race not completed or missing from dataset.',
      });
      continue;
    }

    const entryA = weekend.race.find((r) => r.driverId === driverAId);
    const entryB = weekend.race.find((r) => r.driverId === driverBId);

    const valueA = formatRaceValue(entryA);
    const valueB = formatRaceValue(entryB);

    const aExcluded = !entryA || isExcludedFromParticipation(entryA.status);
    const bExcluded = !entryB || isExcludedFromParticipation(entryB.status);

    if (aExcluded || bExcluded) {
      excludedRounds += 1;
      const reason =
        aExcluded && bExcluded
          ? `Excluded: neither driver started (${valueA} / ${valueB}).`
          : aExcluded
            ? `Excluded: Driver A did not start/participate (${valueA}).`
            : `Excluded: Driver B did not start/participate (${valueB}).`;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: null,
        driverBRank: null,
        reason,
      });
      continue;
    }

    const aDsq = entryA.status === 'dsq';
    const bDsq = entryB.status === 'dsq';

    if (aDsq && bDsq) {
      excludedRounds += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: null,
        driverBRank: null,
        reason: 'Excluded: both drivers disqualified.',
      });
      continue;
    }

    if (aDsq !== bDsq) {
      const winner = aDsq ? 'driverB' : 'driverA';
      if (winner === 'driverA') driverAWins += 1;
      else driverBWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: winner,
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: aDsq ? null : getOfficialOrder(entryA),
        driverBRank: bDsq ? null : getOfficialOrder(entryB),
        reason: aDsq
          ? 'Driver A disqualified; non-disqualified Driver B ranked ahead.'
          : 'Driver B disqualified; non-disqualified Driver A ranked ahead.',
      });
      continue;
    }

    const aClassified = isClassifiedFinish(entryA.status);
    const bClassified = isClassifiedFinish(entryB.status);

    // Double unclassified DNF → excluded
    if (!aClassified && !bClassified) {
      excludedRounds += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: null,
        driverBRank: null,
        reason: 'Excluded: double DNF (both drivers unclassified).',
      });
      continue;
    }

    // One classified (incl. classified retirement), one unclassified DNF
    if (aClassified && !bClassified) {
      driverAWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverA',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: getOfficialOrder(entryA),
        driverBRank: null,
        reason: `Driver A officially classified (${valueA}); Driver B unclassified (${valueB}).`,
      });
      continue;
    }

    if (!aClassified && bClassified) {
      driverBWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverB',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: null,
        driverBRank: getOfficialOrder(entryB),
        reason: `Driver B officially classified (${valueB}); Driver A unclassified (${valueA}).`,
      });
      continue;
    }

    // Both officially classified — compare official positionOrder
    const orderA = getOfficialOrder(entryA);
    const orderB = getOfficialOrder(entryB);

    if (orderA === null || orderB === null) {
      excludedRounds += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: orderA,
        driverBRank: orderB,
        reason: 'Excluded: missing official classification ordering data.',
      });
      continue;
    }

    if (orderA < orderB) {
      driverAWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverA',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: orderA,
        driverBRank: orderB,
        reason: `Driver A classified ahead (${valueA} vs ${valueB}, order ${orderA} vs ${orderB}).`,
      });
    } else if (orderB < orderA) {
      driverBWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverB',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: orderA,
        driverBRank: orderB,
        reason: `Driver B classified ahead (${valueB} vs ${valueA}, order ${orderB} vs ${orderA}).`,
      });
    } else {
      // Identical positionOrder on two classified drivers is contradictory/tied — never invent a winner
      excludedRounds += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: orderA,
        driverBRank: orderB,
        reason: `Excluded: contradictory identical official classification ordering (${orderA}).`,
      });
    }
  }

  return {
    category: 'race',
    driverAWins,
    driverBWins,
    ties,
    sharedRounds: driverAWins + driverBWins + ties,
    excludedRounds,
    totalSeasonRounds: sortedWeekends.length,
    rounds,
    available: true,
    ruleSummary:
      'Grand Prix races only. Uses official classification order (positionOrder) so classified retirements remain eligible. Excludes DNS, WD, absent, double DNF, and double DSQ. Non-disqualified driver beats a single DSQ.',
  };
}
