import { describe, expect, it } from 'vitest';
import { snapshotProvider } from '@/data';
import { calculateQualifyingH2H, calculateRaceH2H } from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from './testFixtures';

describe('calculateQualifyingH2H', () => {
  it('handles normal wins, ties, missing positions, withdrawals, and DSQ cleanly', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 2 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 5 }),
          ],
        }),
        makeWeekend({
          round: 2,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 2, classificationPosition: 10 }),
            makeQualifying({ driverId: 'beta', round: 2, classificationPosition: 10 }),
          ],
        }),
        makeWeekend({
          round: 3,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 3, classificationPosition: 4 }),
            makeQualifying({
              driverId: 'beta',
              round: 3,
              classificationPosition: null,
              statusNote: 'No time set',
            }),
          ],
        }),
        makeWeekend({
          round: 4,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 4, classificationPosition: null }),
            makeQualifying({ driverId: 'beta', round: 4, classificationPosition: null }),
          ],
        }),
        makeWeekend({
          round: 5,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 5, participated: false, classificationPosition: null }),
            makeQualifying({ driverId: 'beta', round: 5, classificationPosition: 3 }),
          ],
        }),
        makeWeekend({
          round: 6,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 6, classificationPosition: 1, isDisqualified: true }),
            makeQualifying({ driverId: 'beta', round: 6, classificationPosition: 8 }),
          ],
        }),
        makeWeekend({
          round: 7,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 7, classificationPosition: 1, isDisqualified: true }),
            makeQualifying({ driverId: 'beta', round: 7, classificationPosition: 2, statusNote: 'Disqualified' }),
          ],
        }),
      ],
    });

    const result = calculateQualifyingH2H(ds, 'alpha', 'beta');
    expect(result.available).toBe(true);
    expect(result.driverAWins).toBe(2); // R1, R3
    expect(result.driverBWins).toBe(1); // R6 (alpha DSQ)
    expect(result.ties).toBe(1); // R2
    expect(result.sharedRounds).toBe(4);
    expect(result.excludedRounds).toBe(3); // R4, R5, R7
    expect(result.rounds.map((r) => r.outcome)).toEqual([
      'driverA',
      'tie',
      'driverA',
      'excluded',
      'excluded',
      'driverB',
      'excluded',
    ]);
  });

  it('returns unavailable when dataset lacks qualifying capability', () => {
    const ds = makeDataset({
      capabilities: {
        hasQualifying: false,
        hasFastestLaps: false,
        hasSprintPoints: false,
        hasStandings: false,
      },
    });
    const result = calculateQualifyingH2H(ds, 'alpha', 'beta');
    expect(result.available).toBe(false);
    expect(result.sharedRounds).toBe(0);
  });

  it('applies official qualifying DSQ correction to 2024 Dutch GP (no longer a tie)', async () => {
    const ds = await snapshotProvider.getSeasonDataset(2024);
    const result = calculateQualifyingH2H(ds, 'sainz', 'albon');
    const zandvoort = result.rounds.find((r) => r.round === 15);
    expect(zandvoort?.outcome).toBe('driverA');
    expect(zandvoort?.driverBValue).toBe('DSQ');
    expect(zandvoort?.driverBRank).toBeNull();
  });

  it('applies all seven verified 2024 and 2025 qualifying DSQ corrections without altering race results', async () => {
    const ds2024 = await snapshotProvider.getSeasonDataset(2024);
    const ds2025 = await snapshotProvider.getSeasonDataset(2025);

    const cases2024 = [
      { round: 8, driverId: 'hulkenberg', label: '2024 Monaco Hulkenberg' },
      { round: 8, driverId: 'kevin_magnussen', label: '2024 Monaco Magnussen' },
      { round: 15, driverId: 'albon', label: '2024 Zandvoort Albon' },
      { round: 17, driverId: 'gasly', label: '2024 Baku Gasly' },
    ];
    for (const c of cases2024) {
      const w = ds2024.weekends.find((wk) => wk.round === c.round)!;
      const q = w.qualifying.find((entry) => entry.driverId === c.driverId)!;
      expect(q.isDisqualified, c.label).toBe(true);
    }

    // Double qualifying DSQ in 2024 Monaco (Haas teammates) -> excluded
    const haasMonaco = calculateQualifyingH2H(ds2024, 'hulkenberg', 'kevin_magnussen');
    expect(haasMonaco.rounds.find((r) => r.round === 8)?.outcome).toBe('excluded');
    // Gasly DSQ in 2024 Baku -> Ricciardo wins
    const baku2024 = calculateQualifyingH2H(ds2024, 'gasly', 'ricciardo');
    expect(baku2024.rounds.find((r) => r.round === 17)?.outcome).toBe('driverB');

    const cases2025 = [
      { round: 17, driverId: 'ocon', label: '2025 Baku Ocon' },
      { round: 18, driverId: 'albon', label: '2025 Singapore Albon' },
      { round: 18, driverId: 'sainz', label: '2025 Singapore Sainz' },
    ];
    for (const c of cases2025) {
      const w = ds2025.weekends.find((wk) => wk.round === c.round)!;
      const q = w.qualifying.find((entry) => entry.driverId === c.driverId)!;
      expect(q.isDisqualified, c.label).toBe(true);
    }

    // 2025 Baku Ocon DSQ -> Bearman wins qualifying H2H for that round
    const haasBaku2025 = calculateQualifyingH2H(ds2025, 'ocon', 'bearman');
    expect(haasBaku2025.rounds.find((r) => r.round === 17)?.outcome).toBe('driverB');

    // 2025 Singapore Williams double qualifying DSQ -> Albon vs Sainz is 9-14 (not 10-14)
    const williams2025 = calculateQualifyingH2H(ds2025, 'albon', 'sainz');
    expect(williams2025.rounds.find((r) => r.round === 18)?.outcome).toBe('excluded');
    expect(williams2025.driverAWins).toBe(9);
    expect(williams2025.driverBWins).toBe(14);
    expect(williams2025.ties).toBe(0);

    // Race results remain unchanged (e.g. Sainz P10 and Albon P14 in 2025 Singapore)
    const singaporeRace = ds2025.weekends.find((w) => w.round === 18)!.race;
    expect(singaporeRace.find((r) => r.driverId === 'sainz')?.finishPosition).toBe(10);
    expect(singaporeRace.find((r) => r.driverId === 'albon')?.finishPosition).toBe(14);
  });
});

describe('calculateRaceH2H', () => {
  it('handles classified retirements, double DNF, DNS, WD, single/double DSQ, and missing order', () => {
    const ds = makeDataset({
      weekends: [
        // R1: Classified retirement (alpha, P17) beats unclassified DNF (beta)
        makeWeekend({
          round: 1,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              status: 'classified',
              statusText: 'Retired',
              positionText: '17',
              finishPosition: 17,
              positionOrder: 17,
            }),
            makeRace({
              driverId: 'beta',
              round: 1,
              status: 'dnf',
              statusText: 'Engine',
              positionText: 'R',
              finishPosition: null,
              positionOrder: 18,
            }),
          ],
        }),
        // R2: Two classified retirements compared via official positionOrder
        makeWeekend({
          round: 2,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 2,
              status: 'classified',
              statusText: 'Retired',
              positionText: '18',
              finishPosition: 18,
              positionOrder: 18,
            }),
            makeRace({
              driverId: 'beta',
              round: 2,
              status: 'classified',
              statusText: 'Retired',
              positionText: '17',
              finishPosition: 17,
              positionOrder: 17,
            }),
          ],
        }),
        // R3: Double unclassified DNF → excluded
        makeWeekend({
          round: 3,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 3,
              status: 'dnf',
              positionText: 'R',
              finishPosition: null,
              positionOrder: 19,
            }),
            makeRace({
              driverId: 'beta',
              round: 3,
              status: 'dnf',
              positionText: 'R',
              finishPosition: null,
              positionOrder: 20,
            }),
          ],
        }),
        // R4: DNS → excluded
        makeWeekend({
          round: 4,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 4,
              status: 'dns',
              positionText: 'R',
              finishPosition: null,
              positionOrder: 20,
            }),
            makeRace({ driverId: 'beta', round: 4, positionText: '5', finishPosition: 5, positionOrder: 5 }),
          ],
        }),
        // R5: WD → excluded
        makeWeekend({
          round: 5,
          race: [
            makeRace({ driverId: 'alpha', round: 5, positionText: '4', finishPosition: 4, positionOrder: 4 }),
            makeRace({
              driverId: 'beta',
              round: 5,
              status: 'wd',
              positionText: 'W',
              finishPosition: null,
              positionOrder: 20,
            }),
          ],
        }),
        // R6: Single DSQ loses even to an unclassified DNF
        makeWeekend({
          round: 6,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 6,
              status: 'dsq',
              positionText: 'D',
              finishPosition: null,
              positionOrder: 20,
            }),
            makeRace({
              driverId: 'beta',
              round: 6,
              status: 'dnf',
              positionText: 'R',
              finishPosition: null,
              positionOrder: 19,
            }),
          ],
        }),
        // R7: Double DSQ → excluded
        makeWeekend({
          round: 7,
          race: [
            makeRace({ driverId: 'alpha', round: 7, status: 'dsq', positionText: 'D', finishPosition: null, positionOrder: 19 }),
            makeRace({ driverId: 'beta', round: 7, status: 'dsq', positionText: 'D', finishPosition: null, positionOrder: 20 }),
          ],
        }),
        // R8: Contradictory identical positionOrder → excluded (never invent ranking)
        makeWeekend({
          round: 8,
          race: [
            makeRace({ driverId: 'alpha', round: 8, positionText: '5', finishPosition: 5, positionOrder: 5 }),
            makeRace({ driverId: 'beta', round: 8, positionText: '5', finishPosition: 5, positionOrder: 5 }),
          ],
        }),
      ],
    });

    const result = calculateRaceH2H(ds, 'alpha', 'beta');
    expect(result.driverAWins).toBe(1); // R1
    expect(result.driverBWins).toBe(2); // R2, R6
    expect(result.ties).toBe(0);
    expect(result.sharedRounds).toBe(3);
    expect(result.excludedRounds).toBe(5);
    expect(result.rounds.map((r) => r.outcome)).toEqual([
      'driverA',
      'driverB',
      'excluded',
      'excluded',
      'excluded',
      'driverB',
      'excluded',
      'excluded',
    ]);
  });

  it('excludes real 2025 double-teammate DSQs (China R2 and Las Vegas R22)', async () => {
    const ds = await snapshotProvider.getSeasonDataset(2025);

    const ferrari = calculateRaceH2H(ds, 'leclerc', 'hamilton');
    const china = ferrari.rounds.find((r) => r.round === 2);
    expect(china?.included).toBe(false);
    expect(china?.outcome).toBe('excluded');
    expect(china?.reason).toMatch(/both drivers disqualified/i);

    const mclaren = calculateRaceH2H(ds, 'norris', 'piastri');
    const vegas = mclaren.rounds.find((r) => r.round === 22);
    expect(vegas?.included).toBe(false);
    expect(vegas?.outcome).toBe('excluded');
    expect(vegas?.reason).toMatch(/both drivers disqualified/i);
  });

  it('excludes non-overlapping rounds for mid-season driver substitution (2024 Ricciardo vs Lawson)', async () => {
    const ds = await snapshotProvider.getSeasonDataset(2024);
    const result = calculateRaceH2H(ds, 'ricciardo', 'lawson');

    expect(result.sharedRounds).toBe(0);
    expect(result.excludedRounds).toBe(24);
    expect(result.driverAWins).toBe(0);
    expect(result.driverBWins).toBe(0);
  });
});
