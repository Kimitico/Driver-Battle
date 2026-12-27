import type {
  CategoryKey,
  CategoryVerdict,
  ComparisonWinner,
  H2HResult,
  NullableMetric,
  SeasonStats,
  VerdictSummary,
} from '@/types';

function evaluateHigherWins(
  key: CategoryKey,
  label: string,
  valueA: NullableMetric,
  valueB: NullableMetric,
  note?: string
): CategoryVerdict {
  if (
    valueA === null ||
    valueB === null ||
    !Number.isFinite(valueA) ||
    !Number.isFinite(valueB)
  ) {
    return {
      key,
      label,
      driverAValue: valueA,
      driverBValue: valueB,
      winner: 'unavailable',
      margin: null,
      note: note ?? 'Insufficient data to compare this category.',
    };
  }

  const diff = Math.round((valueA - valueB) * 100) / 100;
  let winner: ComparisonWinner = 'tie';
  if (diff > 0) winner = 'driverA';
  else if (diff < 0) winner = 'driverB';

  return {
    key,
    label,
    driverAValue: valueA,
    driverBValue: valueB,
    winner,
    margin: Math.abs(diff),
    note,
  };
}

function evaluateH2H(
  key: 'qualifyingH2H' | 'raceH2H',
  label: string,
  h2h: H2HResult
): CategoryVerdict {
  if (!h2h.available || h2h.sharedRounds === 0) {
    return {
      key,
      label,
      driverAValue: null,
      driverBValue: null,
      winner: 'unavailable',
      margin: null,
      note: !h2h.available
        ? 'Session data unavailable.'
        : 'No shared rounds available for head-to-head comparison.',
    };
  }

  return evaluateHigherWins(
    key,
    label,
    h2h.driverAWins,
    h2h.driverBWins,
    `${h2h.sharedRounds} shared rounds (${h2h.ties} tied, ${h2h.excludedRounds} excluded).`
  );
}

/**
 * Evaluates the 7 comparison categories and computes overall score.
 * Unavailable categories are excluded from the denominator.
 */
export function buildVerdictSummary(
  statsA: SeasonStats,
  statsB: SeasonStats,
  qualifyingH2H: H2HResult,
  raceH2H: H2HResult
): VerdictSummary {
  const verdicts: CategoryVerdict[] = [
    evaluateHigherWins('points', 'Championship Points', statsA.points, statsB.points),
    evaluateHigherWins('wins', 'Grand Prix Wins', statsA.wins, statsB.wins),
    evaluateHigherWins('podiums', 'Podiums', statsA.podiums, statsB.podiums),
    evaluateHigherWins('poles', 'Pole Positions', statsA.poles, statsB.poles),
    evaluateHigherWins('fastestLaps', 'Fastest Laps', statsA.fastestLaps, statsB.fastestLaps),
    evaluateH2H('qualifyingH2H', 'Qualifying H2H', qualifyingH2H),
    evaluateH2H('raceH2H', 'Race H2H', raceH2H),
  ];

  let driverA = 0;
  let driverB = 0;
  let ties = 0;
  let unavailable = 0;

  for (const v of verdicts) {
    if (v.winner === 'driverA') driverA += 1;
    else if (v.winner === 'driverB') driverB += 1;
    else if (v.winner === 'tie') ties += 1;
    else unavailable += 1;
  }

  const comparableCount = driverA + driverB + ties;
  let overallWinner: ComparisonWinner = 'unavailable';
  if (comparableCount > 0) {
    if (driverA > driverB) overallWinner = 'driverA';
    else if (driverB > driverA) overallWinner = 'driverB';
    else overallWinner = 'tie';
  }

  return {
    verdicts,
    overallWinner,
    score: { driverA, driverB, ties, unavailable },
  };
}
