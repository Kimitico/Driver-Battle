export type VerificationStatus = 'source-backed' | 'partial' | 'demo';

export interface DataSourceMeta {
  providerId: string;
  providerName: string;
  season: number;
  verificationStatus: VerificationStatus;
  sourceUrl?: string;
  fetchedAt: string;
  license?: string;
  isUnofficialSource: boolean;
  notes?: string;
}

/** Represents a metric that may genuinely be unavailable instead of 0. */
export type NullableMetric<T = number> = T | null;
