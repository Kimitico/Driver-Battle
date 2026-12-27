import type {
  DriverSeasonProfile,
  QualifyingEntry,
  RaceEntry,
  RaceWeekend,
  SeasonDataset,
} from '@/types';

export function makeDriver(id: string, code: string, lastName: string, num: number): DriverSeasonProfile {
  return {
    driver: {
      id,
      code,
      firstName: 'Test',
      lastName,
      permanentNumber: num,
      nationality: 'Test',
      photoUrl: null,
    },
    seasonNumbers: [num],
    teams: [{ id: 'test_team', name: 'Test Team' }],
    roundsEntered: 1,
  };
}

export function makeQualifying(overrides: Partial<QualifyingEntry> & { driverId: string; round: number }): QualifyingEntry {
  return {
    constructorId: 'test_team',
    participated: true,
    classificationPosition: 1,
    q1: '1:20.000',
    q2: '1:19.500',
    q3: '1:19.000',
    bestTimeMs: 79000,
    statusNote: null,
    ...overrides,
  };
}

export function makeRace(overrides: Partial<RaceEntry> & { driverId: string; round: number }): RaceEntry {
  return {
    constructorId: 'test_team',
    status: 'finished',
    statusText: 'Finished',
    positionText: '1',
    finishPosition: 1,
    positionOrder: 1,
    gridPosition: 1,
    lapsCompleted: 50,
    points: 25,
    sprintPoints: null,
    hasFastestLap: false,
    fastestLapTime: '1:22.000',
    fastestLapRank: 2,
    ...overrides,
  };
}

export function makeWeekend(overrides: Partial<RaceWeekend> & { round: number }): RaceWeekend {
  return {
    raceName: `Test GP ${overrides.round}`,
    circuitName: 'Test Circuit',
    locality: 'Test',
    country: 'Test',
    date: `2025-03-${String(overrides.round).padStart(2, '0')}`,
    hasSprint: false,
    qualifyingCompleted: true,
    raceCompleted: true,
    qualifying: [],
    race: [],
    ...overrides,
  };
}

export function makeDataset(overrides?: Partial<SeasonDataset>): SeasonDataset {
  return {
    season: 2025,
    meta: {
      providerId: 'synthetic-test',
      providerName: 'Synthetic Unit Test Fixture',
      season: 2025,
      verificationStatus: 'demo',
      fetchedAt: '2026-01-01T00:00:00.000Z',
      isUnofficialSource: true,
    },
    capabilities: {
      hasQualifying: true,
      hasFastestLaps: true,
      hasSprintPoints: true,
      hasStandings: false,
    },
    drivers: [makeDriver('alpha', 'ALP', 'Alpha', 1), makeDriver('beta', 'BET', 'Beta', 2)],
    weekends: [],
    standings: [],
    reconciliation: null,
    ...overrides,
  };
}
