import { describe, expect, it } from 'vitest';
import { snapshotProvider } from '@/data';
import {
  buildPointsProgression,
  buildQualifyingPositionSeries,
  buildRacePositionSeries,
  calculateSeasonStats,
} from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from './testFixtures';

describe('chartSeries builders', () => {
  it('orders rounds chronologically and preserves null without interpolation', () => {
    const ds = makeDataset({
      weekends: [
        // Deliberately unsorted input order
        makeWeekend({
          round: 3,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 3, classificationPosition: 2 }),
            makeQualifying({ driverId: 'beta', round: 3, classificationPosition: 1, isDisqualified: true }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 3, points: 0, positionText: '12', finishPosition: 12, positionOrder: 12 }),
            makeRace({ driverId: 'beta', round: 3, status: 'dnf', positionText: 'R', finishPosition: null, points: 0 }),
          ],
        }),
        makeWeekend({
          round: 1,
          hasSprint: true,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 1 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 1, points: 25, sprintPoints: 8, finishPosition: 1 }),
            // Beta absent in round 1
          ],
        }),
        makeWeekend({
          round: 2,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 2, classificationPosition: 3 }),
            makeQualifying({ driverId: 'beta', round: 2, classificationPosition: 4 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 2, points: 18, finishPosition: 2 }),
            makeRace({ driverId: 'beta', round: 2, points: 15, finishPosition: 3 }),
          ],
        }),
      ],
    });

    const pts = buildPointsProgression(ds, 'alpha', 'beta');
    expect(pts.map((p) => p.round)).toEqual([1, 2, 3]);
    expect(pts.map((p) => p.driverAPoints)).toEqual([33, 51, 51]); // genuine 0 keeps cumulative 51
    expect(pts.map((p) => p.driverBPoints)).toEqual([null, 15, 15]); // absent R1 stays null, DNF 0 keeps 15

    const racePos = buildRacePositionSeries(ds, 'alpha', 'beta');
    expect(racePos.map((p) => p.driverAPosition)).toEqual([1, 2, 12]);
    expect(racePos.map((p) => p.driverBPosition)).toEqual([null, 3, null]); // absent R1, DNF R3

    const qualiPos = buildQualifyingPositionSeries(ds, 'alpha', 'beta');
    expect(qualiPos.map((p) => p.driverAPosition)).toEqual([1, 3, 2]);
    expect(qualiPos.map((p) => p.driverBPosition)).toEqual([null, 4, null]); // absent R1, DSQ R3
  });

  it('halts cumulative total with null when a started race has missing points', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          race: [makeRace({ driverId: 'alpha', round: 1, points: 25 })],
        }),
        makeWeekend({
          round: 2,
          race: [makeRace({ driverId: 'alpha', round: 2, points: null })],
        }),
        makeWeekend({
          round: 3,
          race: [makeRace({ driverId: 'alpha', round: 3, points: 18 })],
        }),
      ],
    });

    const pts = buildPointsProgression(ds, 'alpha', 'beta');
    expect(pts.map((p) => p.driverAPoints)).toEqual([25, null, null]);
  });

  it('keeps cumulative points flat across known DNF, DSQ, and resumes cleanly after WD/absent', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          race: [
            makeRace({ driverId: 'alpha', round: 1, points: 25 }),
            makeRace({ driverId: 'beta', round: 1, points: 18 }),
          ],
        }),
        makeWeekend({
          round: 2,
          race: [
            makeRace({ driverId: 'alpha', round: 2, status: 'dnf', positionText: 'R', finishPosition: null, points: 0 }),
            makeRace({ driverId: 'beta', round: 2, status: 'dsq', positionText: 'D', finishPosition: null, points: 0 }),
          ],
        }),
        makeWeekend({
          round: 3,
          race: [
            makeRace({ driverId: 'alpha', round: 3, status: 'wd', positionText: 'W', finishPosition: null, points: 0 }),
            // beta has no entry (absent)
          ],
        }),
        makeWeekend({
          round: 4,
          race: [
            makeRace({ driverId: 'alpha', round: 4, points: 10 }),
            makeRace({ driverId: 'beta', round: 4, points: 15 }),
          ],
        }),
      ],
    });

    const pts = buildPointsProgression(ds, 'alpha', 'beta');
    expect(pts.map((p) => p.driverAPoints)).toEqual([25, 25, null, 35]);
    expect(pts.map((p) => p.driverBPoints)).toEqual([18, 18, null, 33]);
  });

  it('includes sprint points even when a driver does not start the Grand Prix (reconciles 58 vs 50)', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          race: [makeRace({ driverId: 'alpha', round: 1, points: 25 })],
        }),
        makeWeekend({
          round: 2,
          hasSprint: true,
          race: [
            makeRace({
              driverId: 'alpha',
              round: 2,
              status: 'dns',
              positionText: 'R',
              finishPosition: null,
              points: 0,
              sprintPoints: 8,
            }),
          ],
        }),
        makeWeekend({
          round: 3,
          race: [makeRace({ driverId: 'alpha', round: 3, points: 25 })],
        }),
      ],
    });

    const stats = calculateSeasonStats(ds, 'alpha');
    const series = buildPointsProgression(ds, 'alpha', 'beta');
    expect(stats.points).toBe(58);
    expect(series.map((p) => p.driverAPoints)).toEqual([25, 33, 58]);
    expect(series[series.length - 1]?.driverAPoints).toBe(stats.points);
  });

  it('keeps cumulative points continuous across real 2024/2025 DSQ, DNF, and WD rounds', async () => {
    const ds2024 = await snapshotProvider.getSeasonDataset(2024);
    const mer2024 = buildPointsProgression(ds2024, 'russell', 'hamilton');
    expect(mer2024.find((p) => p.round === 13)?.driverAPoints).toBe(116);
    expect(mer2024.find((p) => p.round === 14)?.driverAPoints).toBe(116); // Russell DSQ (0 pts)
    expect(mer2024.find((p) => p.round === 15)?.driverAPoints).toBe(122);

    const ds2025 = await snapshotProvider.getSeasonDataset(2025);
    const mcl2025 = buildPointsProgression(ds2025, 'norris', 'piastri');
    expect(mcl2025.find((p) => p.round === 21)).toMatchObject({ driverAPoints: 390, driverBPoints: 366 });
    expect(mcl2025.find((p) => p.round === 22)).toMatchObject({ driverAPoints: 390, driverBPoints: 366 }); // Double DSQ
    expect(mcl2025.find((p) => p.round === 23)).toMatchObject({ driverAPoints: 408, driverBPoints: 392 });
    expect(mcl2025.find((p) => p.round === 24)).toMatchObject({ driverAPoints: 423, driverBPoints: 410 });

    const wil2025 = buildPointsProgression(ds2025, 'sainz', 'albon');
    expect(wil2025.find((p) => p.round === 10)).toMatchObject({ driverAPoints: 13, driverBPoints: 42 }); // Albon DNF
    expect(wil2025.find((p) => p.round === 11)).toMatchObject({ driverAPoints: null, driverBPoints: 42 }); // Sainz WD, Albon DNF
    expect(wil2025.find((p) => p.round === 12)).toMatchObject({ driverAPoints: 13, driverBPoints: 46 }); // Sainz returns
  });
});
