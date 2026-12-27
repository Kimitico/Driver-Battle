import { describe, expect, it } from 'vitest';
import { snapshotProvider } from '@/data';
import { buildVerdictSummary, compareDrivers, ComparisonInputError } from '@/domain';
import type { H2HResult, SeasonStats } from '@/types';
import { makeDataset } from './testFixtures';

describe('buildVerdictSummary', () => {
  it('excludes unavailable categories from denominator and returns unavailable when none compare', () => {
    const emptyStats: SeasonStats = {
      scope: 'season',
      season: 2025,
      driverId: 'a',
      points: null,
      gpPoints: null,
      sprintPoints: null,
      wins: null,
      podiums: null,
      poles: null,
      fastestLaps: null,
      starts: 0,
      classifiedFinishes: 0,
      dnfs: 0,
      avgFinishPosition: null,
      avgQualifyingPosition: null,
      bestFinish: null,
      standingsCheck: { officialPoints: null, delta: null, matched: null },
    };
    const emptyH2H: H2HResult = {
      category: 'race',
      driverAWins: 0,
      driverBWins: 0,
      ties: 0,
      sharedRounds: 0,
      excludedRounds: 0,
      totalSeasonRounds: 0,
      rounds: [],
      available: false,
      ruleSummary: '',
    };

    const allUnavailable = buildVerdictSummary(
      emptyStats,
      { ...emptyStats, driverId: 'b' },
      { ...emptyH2H, category: 'qualifying' },
      emptyH2H
    );

    expect(allUnavailable.overallWinner).toBe('unavailable');
    expect(allUnavailable.score).toEqual({ driverA: 0, driverB: 0, ties: 0, unavailable: 7 });
  });
});

describe('compareDrivers orchestrator', () => {
  it('throws ComparisonInputError for identical, missing, or empty driver IDs', () => {
    const ds = makeDataset();

    expect(() => compareDrivers(ds, 'alpha', 'alpha')).toThrow(ComparisonInputError);
    expect(() => compareDrivers(ds, 'alpha', 'missing_driver')).toThrow(ComparisonInputError);
    expect(() => compareDrivers(ds, '', 'beta')).toThrow(ComparisonInputError);
  });

  it('produces complete, coherent comparisons on real 2024 and 2025 snapshots', async () => {
    const ds2024 = await snapshotProvider.getSeasonDataset(2024);
    const battle2024 = compareDrivers(ds2024, 'max_verstappen', 'norris');

    expect(battle2024.statsA.points).toBe(437);
    expect(battle2024.statsB.points).toBe(374);
    expect(battle2024.statsA.wins).toBe(9);
    expect(battle2024.statsB.wins).toBe(4);
    expect(battle2024.qualifyingH2H.sharedRounds + battle2024.qualifyingH2H.excludedRounds).toBe(24);
    expect(battle2024.raceH2H.sharedRounds + battle2024.raceH2H.excludedRounds).toBe(24);
    expect(battle2024.charts.pointsProgression).toHaveLength(24);
    expect(battle2024.summary.score.unavailable).toBe(0);
    expect(
      battle2024.summary.score.driverA +
        battle2024.summary.score.driverB +
        battle2024.summary.score.ties
    ).toBe(7);

    const ds2025 = await snapshotProvider.getSeasonDataset(2025);
    const battle2025 = compareDrivers(ds2025, 'norris', 'max_verstappen');

    expect(battle2025.statsA.points).toBe(423);
    expect(battle2025.statsB.points).toBe(421);
    expect(battle2025.statsA.wins).toBe(7);
    expect(battle2025.statsB.wins).toBe(8);
    expect(battle2025.raceH2H.sharedRounds + battle2025.raceH2H.excludedRounds).toBe(24);
    expect(battle2025.charts.pointsProgression[23]?.driverAPoints).toBe(423);
    expect(battle2025.charts.pointsProgression[23]?.driverBPoints).toBe(421);
  });
});
