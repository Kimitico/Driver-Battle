import type { SeasonDataset } from '@/types';
import {
  OFFICIAL_POLE_CORRECTIONS,
  QUALIFYING_DISQUALIFICATIONS,
} from '@/data/corrections/officialCorrections';

/**
 * Applies verified, source-documented official Formula 1 corrections on top of
 * an unmodified raw SeasonDataset snapshot.
 *
 * Guarantees:
 * - Never mutates the input dataset or raw JSON snapshot.
 * - Qualifying DSQ corrections only flag qualifying entries (`isDisqualified: true`)
 *   and never alter race results or championship points.
 * - Official pole-position corrections attach `officialPoleDriverId` explicitly
 *   so domain logic never infers poles from starting grid positions.
 * - Preserves original provider provenance and appends a correction note.
 */
export function applyOfficialCorrections(dataset: SeasonDataset): SeasonDataset {
  const dsqCorrections = QUALIFYING_DISQUALIFICATIONS.filter(
    (c) => c.season === dataset.season
  );
  const poleCorrections = OFFICIAL_POLE_CORRECTIONS.filter(
    (c) => c.season === dataset.season
  );

  if (dsqCorrections.length === 0 && poleCorrections.length === 0) {
    return dataset;
  }

  const dsqByRoundAndDriver = new Map<string, string>();
  for (const c of dsqCorrections) {
    dsqByRoundAndDriver.set(`${c.round}:${c.driverId}`, c.reason);
  }

  const poleByRound = new Map<number, string>();
  for (const c of poleCorrections) {
    poleByRound.set(c.round, c.officialPoleDriverId);
  }

  let appliedDsqCount = 0;
  let appliedPoleCount = 0;

  const weekends = dataset.weekends.map((weekend) => {
    const officialPoleDriverId = poleByRound.get(weekend.round);
    let weekendChanged = officialPoleDriverId !== undefined;

    if (officialPoleDriverId !== undefined) {
      appliedPoleCount += 1;
    }

    const qualifying = weekend.qualifying.map((entry) => {
      const reason = dsqByRoundAndDriver.get(`${weekend.round}:${entry.driverId}`);
      if (!reason) return entry;
      weekendChanged = true;
      appliedDsqCount += 1;
      return {
        ...entry,
        isDisqualified: true,
        statusNote: `Disqualified from qualifying: ${reason}`,
      };
    });

    if (!weekendChanged) return weekend;

    return {
      ...weekend,
      ...(officialPoleDriverId !== undefined ? { officialPoleDriverId } : {}),
      qualifying,
    };
  });

  const noteParts: string[] = [];
  if (appliedDsqCount > 0) {
    noteParts.push(
      `${appliedDsqCount} official qualifying DSQ correction(s) applied from Formula 1 rulings (race results and points unchanged).`
    );
  }
  if (appliedPoleCount > 0) {
    noteParts.push(
      `${appliedPoleCount} official Grand Prix pole-position correction(s) applied from Formula 1 records.`
    );
  }

  const existingNotes = dataset.meta.notes?.trim() ?? '';
  const combinedNotes = [existingNotes, ...noteParts].filter(Boolean).join(' ');

  return {
    ...dataset,
    meta: {
      ...dataset.meta,
      notes: combinedNotes,
    },
    weekends,
  };
}
