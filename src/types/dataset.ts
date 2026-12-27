import type {
  DriverSeasonProfile,
  DriverStandingRecord,
  RaceWeekend,
} from './f1';
import type { DataSourceMeta } from './provenance';

export interface DatasetCapabilities {
  hasQualifying: boolean;
  hasFastestLaps: boolean;
  hasSprintPoints: boolean;
  hasStandings: boolean;
}

export interface PointsReconciliationSummary {
  checkedDrivers: number;
  matchedDrivers: number;
  mismatches: Array<{
    driverId: string;
    computedTotalPoints: number;
    officialPoints: number;
    delta: number;
  }>;
}

export interface SeasonDataset {
  season: number;
  meta: DataSourceMeta;
  capabilities: DatasetCapabilities;
  drivers: DriverSeasonProfile[];
  weekends: RaceWeekend[];
  standings: DriverStandingRecord[];
  reconciliation: PointsReconciliationSummary | null;
}

export interface SeasonOption {
  season: number;
  label: string;
  verificationStatus: DataSourceMeta['verificationStatus'];
  roundCount: number;
}
