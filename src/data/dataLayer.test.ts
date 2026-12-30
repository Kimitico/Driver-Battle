import { describe, expect, it, vi } from 'vitest';
import {
  applyOfficialCorrections,
  demoProvider,
  snapshotProvider,
  validateSeasonDataset,
} from '@/data';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';

describe('snapshotProvider', () => {
  it('lists 2024 and 2025 local snapshots without calling fetch()', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const seasons = await snapshotProvider.getAvailableSeasons();

    expect(seasons.map((s) => s.season)).toEqual([2025, 2024]);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('loads valid 2024 snapshot with source-backed or partial provenance and unofficial marker', async () => {
    const ds = await snapshotProvider.getSeasonDataset(2024);
    const result = validateSeasonDataset(ds);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(['source-backed', 'partial']).toContain(ds.meta.verificationStatus);
    expect(ds.meta.isUnofficialSource).toBe(true);
    expect(ds.meta.license).toBe('CC BY-NC-SA 4.0');
    expect(ds.weekends.length).toBeGreaterThanOrEqual(20);
    expect(ds.drivers.length).toBeGreaterThanOrEqual(20);
    expect(ds.capabilities.hasQualifying).toBe(true);
    expect(ds.capabilities.hasStandings).toBe(true);
  });

  it('loads valid 2025 snapshot with source-backed or partial provenance and unofficial marker', async () => {
    const ds = await snapshotProvider.getSeasonDataset(2025);
    const result = validateSeasonDataset(ds);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(['source-backed', 'partial']).toContain(ds.meta.verificationStatus);
    expect(ds.meta.isUnofficialSource).toBe(true);
    expect(ds.meta.license).toBe('CC BY-NC-SA 4.0');
    expect(ds.weekends.length).toBeGreaterThanOrEqual(20);
    expect(ds.drivers.length).toBeGreaterThanOrEqual(20);
    expect(ds.capabilities.hasStandings).toBe(true);
  });

  it('throws cleanly for unsupported seasons', async () => {
    await expect(snapshotProvider.getSeasonDataset(1999)).rejects.toThrow(
      /No local snapshot available/
    );
  });
});

describe('demoProvider', () => {
  it('marks dataset explicitly as demo and passes validation', async () => {
    const ds = await demoProvider.getSeasonDataset(2099);
    const result = validateSeasonDataset(ds);

    expect(result.valid).toBe(true);
    expect(ds.meta.verificationStatus).toBe('demo');
    expect(ds.reconciliation?.mismatches).toEqual([]);
  });
});

describe('validateSeasonDataset', () => {
  it('rejects structurally invalid payloads without silently repairing them', () => {
    expect(validateSeasonDataset(null).valid).toBe(false);
    expect(validateSeasonDataset({}).valid).toBe(false);

    const invalidMetrics = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, bestTimeMs: -100 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 1, points: Number.NaN }),
          ],
        }),
      ],
    });
    const res = validateSeasonDataset(invalidMetrics);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => /bestTimeMs/i.test(e))).toBe(true);
    expect(res.errors.some((e) => /points/i.test(e))).toBe(true);
  });

  it('reports duplicate qualifying positions as warnings rather than errors', () => {
    const tiedDataset = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 10 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 10 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 1, points: 0, finishPosition: 14 }),
            makeRace({ driverId: 'beta', round: 1, points: null, finishPosition: null }),
          ],
        }),
      ],
    });

    const res = validateSeasonDataset(tiedDataset);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.warnings.some((w) => /Duplicate qualifying position P10/i.test(w))).toBe(true);
  });

  it('applies official corrections immutably and records provenance note', () => {
    const base = makeDataset({
      season: 2024,
      drivers: [
        {
          driver: {
            id: 'albon',
            code: 'ALB',
            firstName: 'Alexander',
            lastName: 'Albon',
            permanentNumber: 23,
            nationality: 'Thai',
            photoUrl: null,
          },
          seasonNumbers: [23],
          teams: [{ id: 'williams', name: 'Williams' }],
          roundsEntered: 1,
        },
      ],
      weekends: [
        makeWeekend({
          round: 15,
          qualifying: [
            makeQualifying({ driverId: 'albon', round: 15, classificationPosition: 10 }),
          ],
          race: [
            makeRace({ driverId: 'albon', round: 15, finishPosition: 14, points: 0 }),
          ],
        }),
      ],
    });

    const corrected = applyOfficialCorrections(base);
    expect(base.weekends[0]?.qualifying[0]?.isDisqualified).toBeUndefined();
    expect(corrected.weekends[0]?.qualifying[0]?.isDisqualified).toBe(true);
    expect(corrected.weekends[0]?.race[0]?.finishPosition).toBe(14);
    expect(corrected.meta.notes).toMatch(/qualifying DSQ correction/i);
  });
});
