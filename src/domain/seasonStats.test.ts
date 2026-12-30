import { describe, expect, it } from 'vitest';
import { demoProvider, snapshotProvider } from '@/data';
import { calculateSeasonStats } from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from './testFixtures';

describe('calculateSeasonStats', () => {
  it('computes accurate totals from the demo fixture including sprints and DNFs', async () => {
    const ds = await demoProvider.getSeasonDataset(2099);
    const vance = calculateSeasonStats(ds, 'demo_vance');
    const conti = calculateSeasonStats(ds, 'demo_conti');

    expect(vance.points).toBe(32); // 25 + 7 sprint
    expect(vance.gpPoints).toBe(25);
    expect(vance.sprintPoints).toBe(7);
    expect(vance.wins).toBe(1);
    expect(vance.podiums).toBe(1);
    expect(vance.poles).toBe(1);
    expect(vance.fastestLaps).toBe(0);
    expect(vance.starts).toBe(3);
    expect(vance.classifiedFinishes).toBe(1);
    expect(vance.dnfs).toBe(2);
    expect(vance.bestFinish).toBe(1);
    expect(vance.standingsCheck.matched).toBe(true);

    expect(conti.points).toBe(52); // 19 + 25 + 8 sprint
    expect(conti.wins).toBe(1);
    expect(conti.podiums).toBe(2);
    expect(conti.poles).toBe(1);
    expect(conti.fastestLaps).toBe(2);
    expect(conti.avgFinishPosition).toBe(1.5);
    expect(conti.standingsCheck.matched).toBe(true);
  });

  it('excludes sprint points when includeSprintPoints is false', async () => {
    const ds = await demoProvider.getSeasonDataset(2099);
    const conti = calculateSeasonStats(ds, 'demo_conti', { includeSprintPoints: false });

    expect(conti.gpPoints).toBe(44);
    expect(conti.points).toBe(44);
    expect(conti.sprintPoints).toBe(8);
    expect(conti.standingsCheck.matched).toBeNull();
  });

  it('excludes DSQ results from wins and podiums and distinguishes poles from grid P1', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            // Classified P2, but started on grid P1 due to someone else's penalty
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 2 }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              status: 'dsq',
              positionText: 'D',
              finishPosition: 1,
              gridPosition: 1,
              points: 0,
            }),
          ],
        }),
      ],
    });

    const stats = calculateSeasonStats(ds, 'alpha');
    expect(stats.wins).toBe(0);
    expect(stats.podiums).toBe(0);
    expect(stats.poles).toBe(0); // classification P2, NOT grid P1
    expect(stats.points).toBe(0); // genuine zero
    expect(stats.starts).toBe(1);
    expect(stats.classifiedFinishes).toBe(0);
    expect(stats.dnfs).toBe(0); // DSQ is not a DNF
  });

  it('preserves null for missing fastest laps, points, and qualifying positions', () => {
    const ds = makeDataset({
      capabilities: {
        hasQualifying: true,
        hasFastestLaps: false,
        hasSprintPoints: false,
        hasStandings: false,
      },
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: null }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              points: null,
              hasFastestLap: null,
            }),
          ],
        }),
      ],
    });

    const stats = calculateSeasonStats(ds, 'alpha');
    expect(stats.points).toBeNull();
    expect(stats.poles).toBeNull();
    expect(stats.fastestLaps).toBeNull();
    expect(stats.sprintPoints).toBeNull();
    expect(stats.avgQualifyingPosition).toBeNull();
  });

  it('preserves genuine zero-point finishes as numeric 0 rather than null', () => {
    const ds = makeDataset({
      capabilities: {
        hasQualifying: true,
        hasFastestLaps: true,
        hasSprintPoints: false,
        hasStandings: false,
      },
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 15 })],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              positionText: '14',
              finishPosition: 14,
              positionOrder: 14,
              points: 0,
              hasFastestLap: false,
            }),
          ],
        }),
      ],
    });

    const stats = calculateSeasonStats(ds, 'alpha');
    expect(stats.points).toBe(0);
    expect(stats.wins).toBe(0);
    expect(stats.podiums).toBe(0);
    expect(stats.poles).toBe(0);
    expect(stats.fastestLaps).toBe(0);
    expect(stats.bestFinish).toBe(14);
  });

  it('matches official Formula 1 Grand Prix pole-position counts for 2024 and 2025', async () => {
    const ds2024 = await snapshotProvider.getSeasonDataset(2024);
    expect(calculateSeasonStats(ds2024, 'max_verstappen').poles).toBe(8);
    expect(calculateSeasonStats(ds2024, 'norris').poles).toBe(8);
    expect(calculateSeasonStats(ds2024, 'russell').poles).toBe(4);
    expect(calculateSeasonStats(ds2024, 'leclerc').poles).toBe(3);
    expect(calculateSeasonStats(ds2024, 'sainz').poles).toBe(1);

    const ds2025 = await snapshotProvider.getSeasonDataset(2025);
    expect(calculateSeasonStats(ds2025, 'max_verstappen').poles).toBe(8);
    expect(calculateSeasonStats(ds2025, 'norris').poles).toBe(7);
    expect(calculateSeasonStats(ds2025, 'piastri').poles).toBe(6);
    expect(calculateSeasonStats(ds2025, 'russell').poles).toBe(2);
    expect(calculateSeasonStats(ds2025, 'leclerc').poles).toBe(1);
  });

  it('reconciles 100% of drivers in real 2024 and 2025 snapshots against official standings', async () => {
    for (const year of [2024, 2025]) {
      const ds = await snapshotProvider.getSeasonDataset(year);
      for (const standing of ds.standings) {
        const stats = calculateSeasonStats(ds, standing.driverId);
        expect(stats.standingsCheck.matched, `${year} ${standing.driverId}`).toBe(true);
        expect(stats.standingsCheck.delta, `${year} ${standing.driverId}`).toBe(0);
        expect(stats.wins, `${year} ${standing.driverId} wins`).toBe(standing.officialWins);
      }
    }
  });
});
