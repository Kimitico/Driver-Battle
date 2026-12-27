import type { DriverSeasonProfile } from './f1';
import type { DataSourceMeta, NullableMetric } from './provenance';

export type ComparisonWinner = 'driverA' | 'driverB' | 'tie' | 'unavailable';

export interface ComparisonConfig {
  includeSprintPoints: boolean;
}

export interface PointsReconciliationCheck {
  officialPoints: NullableMetric;
  delta: NullableMetric;
  matched: boolean | null;
}

export interface SeasonStats {
  scope: 'season';
  season: number;
  driverId: string;
  points: NullableMetric;
  gpPoints: NullableMetric;
  sprintPoints: NullableMetric;
  wins: NullableMetric;
  podiums: NullableMetric;
  poles: NullableMetric;
  fastestLaps: NullableMetric;
  starts: number;
  classifiedFinishes: number;
  dnfs: number;
  avgFinishPosition: NullableMetric;
  avgQualifyingPosition: NullableMetric;
  bestFinish: NullableMetric;
  standingsCheck: PointsReconciliationCheck;
}

export interface H2HRoundDetail {
  round: number;
  raceName: string;
  date: string;
  included: boolean;
  outcome: ComparisonWinner | 'excluded';
  driverAValue: string;
  driverBValue: string;
  driverARank: number | null;
  driverBRank: number | null;
  reason: string;
}

export interface H2HResult {
  category: 'qualifying' | 'race';
  driverAWins: number;
  driverBWins: number;
  ties: number;
  sharedRounds: number;
  excludedRounds: number;
  totalSeasonRounds: number;
  rounds: H2HRoundDetail[];
  available: boolean;
  ruleSummary: string;
}

export interface PointsProgressionPoint {
  round: number;
  raceName: string;
  date: string;
  driverAPoints: NullableMetric;
  driverBPoints: NullableMetric;
}

export interface RoundPositionPoint {
  round: number;
  raceName: string;
  date: string;
  driverAPosition: NullableMetric;
  driverBPosition: NullableMetric;
}

export type CategoryKey =
  | 'points'
  | 'wins'
  | 'podiums'
  | 'poles'
  | 'fastestLaps'
  | 'qualifyingH2H'
  | 'raceH2H';

export interface CategoryVerdict {
  key: CategoryKey;
  label: string;
  driverAValue: NullableMetric;
  driverBValue: NullableMetric;
  winner: ComparisonWinner;
  margin: NullableMetric;
  note?: string;
}

export interface VerdictScore {
  driverA: number;
  driverB: number;
  ties: number;
  unavailable: number;
}

export interface VerdictSummary {
  verdicts: CategoryVerdict[];
  overallWinner: ComparisonWinner;
  score: VerdictScore;
}

export interface DriverComparisonResult {
  season: number;
  meta: DataSourceMeta;
  config: ComparisonConfig;
  driverA: DriverSeasonProfile;
  driverB: DriverSeasonProfile;
  statsA: SeasonStats;
  statsB: SeasonStats;
  qualifyingH2H: H2HResult;
  raceH2H: H2HResult;
  summary: VerdictSummary;
  charts: {
    pointsProgression: PointsProgressionPoint[];
    racePositions: RoundPositionPoint[];
    qualifyingPositions: RoundPositionPoint[];
  };
}
