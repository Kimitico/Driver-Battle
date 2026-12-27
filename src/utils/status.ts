import type { ParticipationStatus } from '@/types';

/**
 * Classifies a race entry using Ergast/Jolpica's official `positionText`
 * and human-readable `status` description.
 */
export function classifyRaceStatus(
  positionText: string | null | undefined,
  statusText: string | null | undefined
): ParticipationStatus {
  const pos = (positionText ?? '').trim().toUpperCase();
  const status = (statusText ?? '').trim().toLowerCase();

  if (pos === 'D') return 'dsq';
  if (pos === 'W') return 'wd';
  if (pos === 'F') return 'dnq';
  if (pos === 'N') return 'dnf';

  if (status.includes('disqualif')) return 'dsq';
  if (status.includes('withdrew') || status.includes('withdrawn')) return 'wd';
  if (status.includes('did not start')) return 'dns';
  if (status.includes('did not qualify') || status.includes('did not prequalify')) {
    return 'dnq';
  }

  const isNumericClassification = /^\d+$/.test(pos);

  if (isNumericClassification) {
    if (status === 'finished') return 'finished';
    if (status.startsWith('+') || status.includes('lap')) return 'lapped';
    // Driver retired or had an issue but completed enough distance to be officially classified
    return 'classified';
  }

  if (pos === 'R') {
    if (status.includes('did not start')) return 'dns';
    return 'dnf';
  }

  return 'dnf';
}

export function isClassifiedFinish(status: ParticipationStatus): boolean {
  return status === 'finished' || status === 'lapped' || status === 'classified';
}

export function isExcludedFromParticipation(status: ParticipationStatus): boolean {
  return status === 'dns' || status === 'wd' || status === 'dnq' || status === 'absent';
}

/**
 * Parses an F1 lap time string ("1:18.234" or "58.120") into milliseconds.
 * Returns null if missing or malformed.
 */
export function parseLapTimeToMs(lapTime: string | null | undefined): number | null {
  if (!lapTime) return null;
  const trimmed = lapTime.trim();
  if (!trimmed) return null;

  const colonMatch = /^(\d+):(\d{1,2})\.(\d{1,3})$/.exec(trimmed);
  if (colonMatch) {
    const minutes = Number(colonMatch[1]);
    const seconds = Number(colonMatch[2]);
    const msStr = colonMatch[3] ?? '0';
    const ms = Number(msStr.padEnd(3, '0'));
    if (seconds >= 60) return null;
    return minutes * 60_000 + seconds * 1_000 + ms;
  }

  const secondsMatch = /^(\d{1,2})\.(\d{1,3})$/.exec(trimmed);
  if (secondsMatch) {
    const seconds = Number(secondsMatch[1]);
    const msStr = secondsMatch[2] ?? '0';
    const ms = Number(msStr.padEnd(3, '0'));
    return seconds * 1_000 + ms;
  }

  return null;
}
