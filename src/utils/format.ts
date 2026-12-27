import type { DriverSeasonProfile, NullableMetric } from '@/types';

export function formatDriverFullName(profile: DriverSeasonProfile): string {
  return `${profile.driver.firstName} ${profile.driver.lastName}`.trim();
}

export function formatDriverShortCode(profile: DriverSeasonProfile): string {
  if (profile.driver.code) return profile.driver.code.toUpperCase();
  return profile.driver.lastName.slice(0, 3).toUpperCase();
}

export function formatDriverNumberLabel(profile: DriverSeasonProfile): string {
  const permanent = profile.driver.permanentNumber;
  if (permanent !== null) return `#${permanent}`;
  const firstSeason = profile.seasonNumbers[0];
  if (firstSeason !== undefined) return `#${firstSeason}`;
  return '—';
}

export function formatDriverTeams(profile: DriverSeasonProfile): string {
  if (profile.teams.length === 0) return 'Unknown Team';
  return profile.teams.map((t) => t.name).join(' / ');
}

export function formatDriverOptionLabel(profile: DriverSeasonProfile): string {
  const name = formatDriverFullName(profile);
  const code = formatDriverShortCode(profile);
  const teams = formatDriverTeams(profile);
  return `${name} (${code}) — ${teams}`;
}

export function formatDelta(value: NullableMetric): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  if (value === 0) return '0';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
