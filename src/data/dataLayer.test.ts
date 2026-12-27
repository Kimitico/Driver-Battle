import { describe, expect, it, vi } from 'vitest';
import { demoProvider, snapshotProvider, validateSeasonDataset } from '@/data';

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
