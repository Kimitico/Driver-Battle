export type ParticipationStatus =
  | 'finished'
  | 'lapped'
  | 'classified'
  | 'dnf'
  | 'dns'
  | 'dnq'
  | 'dsq'
  | 'wd'
  | 'absent';

export interface ConstructorRef {
  id: string;
  name: string;
}

export interface Driver {
  id: string;
  code: string | null;
  firstName: string;
  lastName: string;
  permanentNumber: number | null;
  nationality: string | null;
  photoUrl: string | null;
}

export interface DriverSeasonProfile {
  driver: Driver;
  seasonNumbers: number[];
  teams: ConstructorRef[];
  roundsEntered: number;
}

export interface QualifyingEntry {
  driverId: string;
  constructorId: string;
  round: number;
  participated: boolean;
  classificationPosition: number | null;
  q1: string | null;
  q2: string | null;
  q3: string | null;
  bestTimeMs: number | null;
  statusNote: string | null;
  isDisqualified?: boolean;
}

export interface RaceEntry {
  driverId: string;
  constructorId: string;
  round: number;
  status: ParticipationStatus;
  statusText: string;
  positionText: string;
  /** Official classified finishing position; null for NC/DNF/DSQ/DNS/WD. */
  finishPosition: number | null;
  /** Source-provided ordering in the official results table (used for classification H2H). */
  positionOrder: number | null;
  gridPosition: number | null;
  lapsCompleted: number | null;
  /** Official Grand Prix points awarded (includes fastest-lap bonus point when applicable). */
  points: number | null;
  /** Official Sprint Race points awarded on sprint weekends; null if no sprint or unavailable. */
  sprintPoints: number | null;
  /** True when driver recorded the race fastest lap (rank 1); null when unavailable. */
  hasFastestLap: boolean | null;
  fastestLapTime: string | null;
  fastestLapRank: number | null;
}

export interface RaceWeekend {
  round: number;
  raceName: string;
  circuitName: string;
  locality: string;
  country: string;
  date: string;
  hasSprint: boolean;
  qualifyingCompleted: boolean;
  raceCompleted: boolean;
  /**
   * Optional explicitly verified official Formula 1 Grand Prix pole-position driver ID.
   * Provided only by the documented correction layer when the fastest qualifier differs
   * from the official F1 pole record (never inferred from `race.gridPosition`).
   */
  officialPoleDriverId?: string;
  qualifying: QualifyingEntry[];
  race: RaceEntry[];
}

export interface DriverStandingRecord {
  driverId: string;
  position: number | null;
  positionText: string;
  officialPoints: number | null;
  officialWins: number | null;
  constructorIds: string[];
}
