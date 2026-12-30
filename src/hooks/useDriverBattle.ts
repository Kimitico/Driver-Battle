import { useCallback, useEffect, useMemo, useState } from 'react';
import type { F1DataProvider } from '@/data';
import { compareDrivers, ComparisonInputError } from '@/domain';
import type {
  DriverComparisonResult,
  DriverSeasonProfile,
  SeasonDataset,
  SeasonOption,
} from '@/types';
import { readBattleUrlState, writeBattleUrlState } from '@/utils/urlState';

export interface DriverBattleState {
  seasons: SeasonOption[];
  selectedSeason: number | null;
  dataset: SeasonDataset | null;
  drivers: DriverSeasonProfile[];
  driverAId: string;
  driverBId: string;
  comparison: DriverComparisonResult | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
  setSeason: (season: number) => void;
  setDriverA: (driverId: string) => void;
  setDriverB: (driverId: string) => void;
  swapDrivers: () => void;
  retry: () => void;
}

export function pickDefaultPair(
  dataset: SeasonDataset,
  preferredA: string | null,
  preferredB: string | null
): { driverAId: string; driverBId: string; notice: string | null } {
  const ids = new Set(dataset.drivers.map((d) => d.driver.id));

  // Prefer top-2 standings drivers when available, otherwise first two in driver list
  const orderedDefaults =
    dataset.standings.length >= 2
      ? dataset.standings.map((s) => s.driverId).filter((id) => ids.has(id))
      : dataset.drivers.map((d) => d.driver.id);

  const pickFallbackExcluding = (excludedId: string): string =>
    orderedDefaults.find((id) => id !== excludedId) ??
    dataset.drivers.find((d) => d.driver.id !== excludedId)?.driver.id ??
    '';

  const notices: string[] = [];

  const validA = preferredA && ids.has(preferredA) ? preferredA : '';
  const validB = preferredB && ids.has(preferredB) ? preferredB : '';

  if (preferredA && !validA) {
    notices.push(`"${preferredA}" did not compete in ${dataset.season}. Selected a valid default.`);
  }
  if (preferredB && !validB) {
    notices.push(`"${preferredB}" did not compete in ${dataset.season}. Selected a valid default.`);
  }

  let nextA = validA;
  let nextB = validB;

  if (!nextA && !nextB) {
    nextA = orderedDefaults[0] ?? dataset.drivers[0]?.driver.id ?? '';
    nextB = pickFallbackExcluding(nextA);
  } else if (!nextA) {
    // Preserve valid Driver B and pick a distinct fallback for Driver A
    nextA = pickFallbackExcluding(nextB);
  } else if (!nextB) {
    // Preserve valid Driver A and pick a distinct fallback for Driver B
    nextB = pickFallbackExcluding(nextA);
  } else if (nextA === nextB) {
    // Both explicitly provided and valid, yet identical
    const alternative = pickFallbackExcluding(nextA);
    if (alternative) {
      nextB = alternative;
      notices.push('Same driver cannot be compared against themselves. Updated Driver B.');
    }
  }

  return {
    driverAId: nextA,
    driverBId: nextB,
    notice: notices.length > 0 ? notices.join(' ') : null,
  };
}

export function useDriverBattle(provider: F1DataProvider): DriverBattleState {
  const initialUrl = useMemo(() => readBattleUrlState(), []);

  const [seasons, setSeasons] = useState<SeasonOption[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [dataset, setDataset] = useState<SeasonDataset | null>(null);
  const [driverAId, setDriverAId] = useState<string>(initialUrl.driverAId ?? '');
  const [driverBId, setDriverBId] = useState<string>(initialUrl.driverBId ?? '');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [seasonNotice, setSeasonNotice] = useState<string | null>(null);
  const [driverNotice, setDriverNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const notice = useMemo(() => {
    const parts = [seasonNotice, driverNotice].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : null;
  }, [seasonNotice, driverNotice]);

  // Load available seasons once on mount / retry
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    provider
      .getAvailableSeasons()
      .then((list) => {
        if (!active) return;
        setSeasons(list);
        if (list.length === 0) {
          setSelectedSeason(null);
          setDataset(null);
          setError('No season datasets are available from this data provider.');
          setLoading(false);
          return;
        }

        const urlSeason = initialUrl.season;
        const matchedSeason = list.find((s) => s.season === urlSeason);
        const targetSeason = matchedSeason ? matchedSeason.season : (list[0]?.season ?? null);

        if (urlSeason !== null && !matchedSeason) {
          setSeasonNotice(
            `Season ${urlSeason} is unavailable. Showing ${targetSeason ?? 'latest'} instead.`
          );
        } else {
          setSeasonNotice(null);
        }

        setSelectedSeason((prev) => prev ?? targetSeason);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load available seasons.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [provider, initialUrl.season, reloadKey]);

  // Load selected season dataset
  useEffect(() => {
    if (selectedSeason === null) return;
    let active = true;
    setLoading(true);
    setError(null);

    provider
      .getSeasonDataset(selectedSeason)
      .then((ds) => {
        if (!active) return;
        setDataset(ds);

        const resolved = pickDefaultPair(
          ds,
          driverAId || initialUrl.driverAId,
          driverBId || initialUrl.driverBId
        );
        setDriverAId(resolved.driverAId);
        setDriverBId(resolved.driverBId);
        setDriverNotice(resolved.notice);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDataset(null);
        setError(
          err instanceof Error
            ? err.message
            : `Failed to load ${selectedSeason} season dataset.`
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
    // Intentionally only re-fetch when season, provider, or explicit retry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, selectedSeason, reloadKey]);

  // Sync valid selections to URL query params
  useEffect(() => {
    if (selectedSeason === null || loading) return;
    writeBattleUrlState({
      season: selectedSeason,
      driverAId: driverAId || null,
      driverBId: driverBId || null,
    });
  }, [selectedSeason, driverAId, driverBId, loading]);

  const setSeason = useCallback((season: number) => {
    setSeasonNotice(null);
    setDriverNotice(null);
    setSelectedSeason(season);
  }, []);

  const setDriverA = useCallback(
    (nextId: string) => {
      if (!nextId || nextId === driverBId) return;
      setSeasonNotice(null);
      setDriverNotice(null);
      setDriverAId(nextId);
    },
    [driverBId]
  );

  const setDriverB = useCallback(
    (nextId: string) => {
      if (!nextId || nextId === driverAId) return;
      setSeasonNotice(null);
      setDriverNotice(null);
      setDriverBId(nextId);
    },
    [driverAId]
  );

  const swapDrivers = useCallback(() => {
    if (!driverAId || !driverBId || driverAId === driverBId) return;
    setSeasonNotice(null);
    setDriverNotice(null);
    setDriverAId(driverBId);
    setDriverBId(driverAId);
  }, [driverAId, driverBId]);

  const retry = useCallback(() => {
    setSeasonNotice(null);
    setDriverNotice(null);
    setReloadKey((k) => k + 1);
  }, []);

  const comparison = useMemo<DriverComparisonResult | null>(() => {
    if (!dataset || !driverAId || !driverBId || driverAId === driverBId) {
      return null;
    }
    try {
      return compareDrivers(dataset, driverAId, driverBId);
    } catch (err) {
      if (err instanceof ComparisonInputError) {
        return null;
      }
      throw err;
    }
  }, [dataset, driverAId, driverBId]);

  return {
    seasons,
    selectedSeason,
    dataset,
    drivers: dataset?.drivers ?? [],
    driverAId,
    driverBId,
    comparison,
    loading,
    error,
    notice,
    setSeason,
    setDriverA,
    setDriverB,
    swapDrivers,
    retry,
  };
}
