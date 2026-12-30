import { Badge, Card } from '@/components/ui';
import { ComparisonBarRow } from '@/components/stats/ComparisonBarRow';
import type { CategoryKey, DriverComparisonResult } from '@/types';
import { formatDriverShortCode } from '@/utils/format';

export interface SeasonStatsPanelProps {
  comparison: DriverComparisonResult;
}

const SEASON_METRIC_KEYS: CategoryKey[] = [
  'points',
  'wins',
  'podiums',
  'poles',
  'fastestLaps',
];

export function SeasonStatsPanel({ comparison }: SeasonStatsPanelProps) {
  const codeA = formatDriverShortCode(comparison.driverA);
  const codeB = formatDriverShortCode(comparison.driverB);

  const metricVerdicts = SEASON_METRIC_KEYS.map((key) =>
    comparison.summary.verdicts.find((v) => v.key === key)
  ).filter((v): v is NonNullable<typeof v> => Boolean(v));

  return (
    <Card accent="top-red" aria-labelledby="season-stats-heading">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-f1-border pb-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-f1-red-text">
            Season Scope · {comparison.season}
          </p>
          <h2
            id="season-stats-heading"
            className="f1-heading mt-0.5 text-2xl font-bold text-white"
          >
            Core Season Statistics
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline-red">{codeA}</Badge>
          <span className="font-mono text-[10px] uppercase text-f1-subtle">vs</span>
          <Badge variant="neutral">{codeB}</Badge>
        </div>
      </div>

      <div className="mt-1">
        {metricVerdicts.map((verdict) => (
          <ComparisonBarRow
            key={verdict.key}
            verdict={verdict}
            driverACode={codeA}
            driverBCode={codeB}
          />
        ))}
      </div>

      <p className="mt-3 border-t border-f1-border pt-3 text-xs text-f1-muted">
        Championship points include Sprint Race points when applicable. Pole positions follow
        official Formula 1 Grand Prix records (Sprint Shootout excluded; verified corrections
        applied where pre-race penalties changed the official pole holder).
      </p>
    </Card>
  );
}
