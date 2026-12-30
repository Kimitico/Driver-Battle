export interface QualifyingDisqualificationCorrection {
  season: number;
  round: number;
  driverId: string;
  session: 'qualifying';
  correctedStatus: 'dsq';
  reason: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface OfficialPoleCorrection {
  season: number;
  round: number;
  /** Driver officially credited with Grand Prix pole position by Formula 1. */
  officialPoleDriverId: string;
  /** Driver who set the fastest time in qualifying before grid penalties applied. */
  fastestQualifierDriverId: string;
  reason: string;
  sourceLabel: string;
  sourceUrl: string;
}

/**
 * Verified official Formula 1 qualifying disqualifications missing from the
 * upstream Jolpica/Ergast static snapshots.
 *
 * Raw snapshot files under src/data/snapshots/ are intentionally preserved
 * unmodified. Corrections are applied at load time and affect qualifying
 * classification / H2H only (race results and championship points are never altered).
 */
export const QUALIFYING_DISQUALIFICATIONS: readonly QualifyingDisqualificationCorrection[] = [
  // 2024 Season
  {
    season: 2024,
    round: 8,
    driverId: 'hulkenberg',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'DRS rear wing slot gap exceeded 85mm technical limit (Monaco GP).',
    sourceLabel: 'Formula 1 — Haas drivers disqualified from Monaco qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/haas-drivers-magnussen-and-hulkenberg-disqualified-from-monaco.2CkXFmcYpX6SOqZmkWeUCR',
  },
  {
    season: 2024,
    round: 8,
    driverId: 'kevin_magnussen',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'DRS rear wing slot gap exceeded 85mm technical limit (Monaco GP).',
    sourceLabel: 'Formula 1 — Haas drivers disqualified from Monaco qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/haas-drivers-magnussen-and-hulkenberg-disqualified-from-monaco.2CkXFmcYpX6SOqZmkWeUCR',
  },
  {
    season: 2024,
    round: 15,
    driverId: 'albon',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'Floor body lay outside regulatory volume under Technical Regulations Art. 3.5.1 a (Dutch GP).',
    sourceLabel: 'Formula 1 — Albon disqualified from Dutch GP qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/breaking-albon-disqualified-from-dutch-gp-qualifying-over-illegal-williams.5vOsTexc4Nsdw38EQO98sr',
  },
  {
    season: 2024,
    round: 17,
    driverId: 'gasly',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'Exceeded instantaneous fuel mass flow limit in Q2 under Art. 5.2.3 (Azerbaijan GP).',
    sourceLabel: 'Formula 1 — Gasly disqualified from Azerbaijan GP qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/breaking-gasly-disqualified-from-qualifying-at-azerbaijan-grand-prix-over.6ks7FOpUxuLLpmKwmX1xwh',
  },
  // 2025 Season
  {
    season: 2025,
    round: 17,
    driverId: 'ocon',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'Rear wing main plane tip deflection test failure under Art. 3.15.17 (Azerbaijan GP).',
    sourceLabel: 'Formula 1 — 2025 Azerbaijan GP qualifying results',
    sourceUrl:
      'https://www.formula1.com/en/results/2025/races/1269/azerbaijan/qualifying',
  },
  {
    season: 2025,
    round: 18,
    driverId: 'albon',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'DRS rear wing gap exceeded 85mm maximum limit under Art. 3.10.10 g (Singapore GP).',
    sourceLabel: 'Formula 1 — Williams drivers disqualified from Singapore GP qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/williams-drivers-disqualified-from-singapore-gp-qualifying-for-technical.hk0NFVQ3Wpp2hitKXdUhu',
  },
  {
    season: 2025,
    round: 18,
    driverId: 'sainz',
    session: 'qualifying',
    correctedStatus: 'dsq',
    reason: 'DRS rear wing gap exceeded 85mm maximum limit under Art. 3.10.10 g (Singapore GP).',
    sourceLabel: 'Formula 1 — Williams drivers disqualified from Singapore GP qualifying',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/williams-drivers-disqualified-from-singapore-gp-qualifying-for-technical.hk0NFVQ3Wpp2hitKXdUhu',
  },
];

/**
 * Verified official Formula 1 Grand Prix pole-position attributions where the
 * upstream Jolpica qualifying classification P1 differs from the official F1
 * pole-position record due to pre-race grid penalties applied to the fastest qualifier.
 *
 * Domain calculators NEVER infer poles from `race.gridPosition`. Instead, these
 * explicitly documented official corrections override `officialPoleDriverId`
 * while preserving the raw qualifying snapshot intact.
 */
export const OFFICIAL_POLE_CORRECTIONS: readonly OfficialPoleCorrection[] = [
  {
    season: 2024,
    round: 14,
    officialPoleDriverId: 'leclerc',
    fastestQualifierDriverId: 'max_verstappen',
    reason:
      'Verstappen set the fastest qualifying time but served a 10-place grid penalty for a new ICE; Leclerc was officially credited with pole position (Belgian GP).',
    sourceLabel: 'Formula 1 — 2024 Pirelli Pole Position Award',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/2024-pirelli-pole-position-award.1xg058HGavMUABzFTB1qcj',
  },
  {
    season: 2024,
    round: 23,
    officialPoleDriverId: 'russell',
    fastestQualifierDriverId: 'max_verstappen',
    reason:
      'Verstappen set the fastest qualifying time but received a 1-place grid penalty for driving unnecessarily slowly on a cool-down lap; Russell was officially credited with pole position (Qatar GP).',
    sourceLabel: 'Formula 1 — Qatar GP qualifying report',
    sourceUrl:
      'https://www.formula1.com/en/latest/article/verstappen-beats-russell-to-surprise-pole-position-in-qatar-by-just-0-055s.3JBYIEP2IM8lEXsAmyId66',
  },
];
