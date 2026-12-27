import type { H2HResult, H2HRoundDetail, QualifyingEntry, SeasonDataset } from '@/types';
import { isQualifyingDisqualified } from '@/domain/seasonStats';

function formatQualifyingValue(entry: QualifyingEntry | undefined): string {
  if (!entry || !entry.participated) return 'DNS / Absent';
  if (isQualifyingDisqualified(entry)) return 'DSQ';
  if (entry.classificationPosition !== null && Number.isFinite(entry.classificationPosition)) {
    return `P${entry.classificationPosition}`;
  }
  return entry.statusNote ?? 'No classification';
}

/**
 * Computes Grand Prix Qualifying Head-to-Head strictly across rounds
 * where both drivers participated. Sprint Qualifying is never included.
 */
export function calculateQualifyingH2H(
  dataset: SeasonDataset,
  driverAId: string,
  driverBId: string
): H2HResult {
  const sortedWeekends = [...dataset.weekends].sort((a, b) => a.round - b.round);
  const completedQualifying = sortedWeekends.filter((w) => w.qualifyingCompleted);

  if (!dataset.capabilities.hasQualifying || completedQualifying.length === 0) {
    return {
      category: 'qualifying',
      driverAWins: 0,
      driverBWins: 0,
      ties: 0,
      sharedRounds: 0,
      excludedRounds: sortedWeekends.length,
      totalSeasonRounds: sortedWeekends.length,
      rounds: [],
      available: false,
      ruleSummary: 'Qualifying data is unavailable for this season dataset.',
    };
  }

  let driverAWins = 0;
  let driverBWins = 0;
  let ties = 0;
  let excludedRounds = 0;
  const rounds: H2HRoundDetail[] = [];

  for (const weekend of sortedWeekends) {
    if (!weekend.qualifyingCompleted) {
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
        reason: 'Qualifying session not completed or missing from dataset.',
      });
      continue;
    }

    const entryA = weekend.qualifying.find((q) => q.driverId === driverAId);
    const entryB = weekend.qualifying.find((q) => q.driverId === driverBId);

    const aParticipated = Boolean(entryA?.participated);
    const bParticipated = Boolean(entryB?.participated);

    const valueA = formatQualifyingValue(entryA);
    const valueB = formatQualifyingValue(entryB);
    const rankA = entryA?.classificationPosition ?? null;
    const rankB = entryB?.classificationPosition ?? null;

    if (!aParticipated || !bParticipated) {
      excludedRounds += 1;
      const missingWho =
        !aParticipated && !bParticipated
          ? 'Neither driver participated'
          : !aParticipated
            ? 'Driver A did not participate'
            : 'Driver B did not participate';
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: false,
        outcome: 'excluded',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: rankA,
        driverBRank: rankB,
        reason: `${missingWho} in qualifying.`,
      });
      continue;
    }

    const aDsq = entryA ? isQualifyingDisqualified(entryA) : false;
    const bDsq = entryB ? isQualifyingDisqualified(entryB) : false;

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
        reason: 'Both drivers disqualified from qualifying.',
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
        driverARank: aDsq ? null : rankA,
        driverBRank: bDsq ? null : rankB,
        reason: aDsq
          ? 'Driver A disqualified from qualifying; non-disqualified Driver B wins.'
          : 'Driver B disqualified from qualifying; non-disqualified Driver A wins.',
      });
      continue;
    }

    const aHasPos = rankA !== null && Number.isFinite(rankA) && rankA > 0;
    const bHasPos = rankB !== null && Number.isFinite(rankB) && rankB > 0;

    if (!aHasPos && !bHasPos) {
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
        reason: 'Neither driver obtained a valid qualifying classification position.',
      });
      continue;
    }

    if (aHasPos && !bHasPos) {
      driverAWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverA',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: rankA,
        driverBRank: null,
        reason: 'Only Driver A obtained a valid qualifying classification position.',
      });
      continue;
    }

    if (!aHasPos && bHasPos) {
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
        driverBRank: rankB,
        reason: 'Only Driver B obtained a valid qualifying classification position.',
      });
      continue;
    }

    if (rankA! < rankB!) {
      driverAWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverA',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: rankA,
        driverBRank: rankB,
        reason: `Driver A qualified ahead (${valueA} vs ${valueB}).`,
      });
    } else if (rankB! < rankA!) {
      driverBWins += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'driverB',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: rankA,
        driverBRank: rankB,
        reason: `Driver B qualified ahead (${valueB} vs ${valueA}).`,
      });
    } else {
      ties += 1;
      rounds.push({
        round: weekend.round,
        raceName: weekend.raceName,
        date: weekend.date,
        included: true,
        outcome: 'tie',
        driverAValue: valueA,
        driverBValue: valueB,
        driverARank: rankA,
        driverBRank: rankB,
        reason: `Identical qualifying classification position (${valueA}).`,
      });
    }
  }

  return {
    category: 'qualifying',
    driverAWins,
    driverBWins,
    ties,
    sharedRounds: driverAWins + driverBWins + ties,
    excludedRounds,
    totalSeasonRounds: sortedWeekends.length,
    rounds,
    available: true,
    ruleSummary:
      'Grand Prix qualifying only (Sprint Qualifying excluded). Lower classification position wins; identical positions are ties. Non-participation, withdrawals, and double DSQs are excluded.',
  };
}
