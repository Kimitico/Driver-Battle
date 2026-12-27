export interface BattleUrlState {
  season: number | null;
  driverAId: string | null;
  driverBId: string | null;
}

export function readBattleUrlState(): BattleUrlState {
  if (typeof window === 'undefined') {
    return { season: null, driverAId: null, driverBId: null };
  }

  const params = new URLSearchParams(window.location.search);
  const rawSeason = params.get('season');
  const parsedSeason = rawSeason ? Number(rawSeason) : NaN;
  const season = Number.isInteger(parsedSeason) && parsedSeason >= 1950 ? parsedSeason : null;

  const rawA = params.get('a')?.trim() ?? '';
  const rawB = params.get('b')?.trim() ?? '';

  return {
    season,
    driverAId: rawA.length > 0 ? rawA : null,
    driverBId: rawB.length > 0 ? rawB : null,
  };
}

export function writeBattleUrlState(state: {
  season: number | null;
  driverAId: string | null;
  driverBId: string | null;
}): void {
  if (typeof window === 'undefined') return;

  const params = new URLSearchParams(window.location.search);

  if (state.season !== null) {
    params.set('season', String(state.season));
  } else {
    params.delete('season');
  }

  if (state.driverAId) {
    params.set('a', state.driverAId);
  } else {
    params.delete('a');
  }

  if (state.driverBId) {
    params.set('b', state.driverBId);
  } else {
    params.delete('b');
  }

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
}
