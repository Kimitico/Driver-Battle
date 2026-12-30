import type { DriverSeasonProfile, NullableMetric } from '@/types';

export function formatDriverFullName(profile: DriverSeasonProfile): string {
  return `${profile.driver.firstName} ${profile.driver.lastName}`.trim();
}

export function formatDriverShortCode(profile: DriverSeasonProfile): string {
  if (profile.driver.code) return profile.driver.code.toUpperCase();
  return profile.driver.lastName.slice(0, 3).toUpperCase();
}

/**
 * Formats a driver's racing number using historical season-specific car numbers
 * from race data first (e.g. Verstappen #1 and Norris #4 in 2024–2025), falling
 * back to the driver's permanent/current number only when season numbers are absent.
 */
export function formatDriverNumberLabel(profile: DriverSeasonProfile): string {
  if (profile.seasonNumbers.length > 0) {
    return profile.seasonNumbers.map((n) => `#${n}`).join(' / ');
  }
  const permanent = profile.driver.permanentNumber;
  if (permanent !== null) return `#${permanent}`;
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

/**
 * Replaces generic "Driver A" / "Driver B" tokens in domain-generated
 * round-level explanations with actual driver codes (e.g. "NOR" / "VER").
 */
export function formatRoundReason(
  reason: string,
  driverACode: string,
  driverBCode: string
): string {
  return reason
    .replace(/\bDriver A\b/g, driverACode)
    .replace(/\bDriver B\b/g, driverBCode);
}
