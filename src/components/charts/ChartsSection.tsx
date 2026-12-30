import { useState } from 'react';
import { Badge, Card, Tabs, type TabItem } from '@/components/ui';
import type { DriverComparisonResult } from '@/types';
import { formatDriverShortCode } from '@/utils/format';
import { PointsProgressionChart } from './PointsProgressionChart';
import { PositionComparisonChart } from './PositionComparisonChart';

export interface ChartsSectionProps {
  comparison: DriverComparisonResult;
}

type ChartTab = 'points' | 'positions';

/**
 * Lazy-loaded Recharts analytics section.
 * Uses `mountInactive={false}` so only the active chart tab is rendered,
 * preventing Recharts ResponsiveContainer from mounting inside hidden zero-width tabs.
 */
export default function ChartsSection({ comparison }: ChartsSectionProps) {
  const [activeTab, setActiveTab] = useState<ChartTab>('points');

  const codeA = formatDriverShortCode(comparison.driverA);
  const codeB = formatDriverShortCode(comparison.driverB);

  const items: TabItem[] = [
    {
      id: 'points',
      label: 'Points Progression',
      content: (
        <PointsProgressionChart
          data={comparison.charts.pointsProgression}
          codeA={codeA}
          codeB={codeB}
          season={comparison.season}
        />
      ),
    },
    {
      id: 'positions',
      label: 'Position Comparison',
      content: (
        <PositionComparisonChart
          raceData={comparison.charts.racePositions}
          qualifyingData={comparison.charts.qualifyingPositions}
          codeA={codeA}
          codeB={codeB}
          season={comparison.season}
        />
      ),
    },
  ];

  return (
    <Card accent="top-red" aria-labelledby="charts-section-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-f1-red-text">
            Season Telemetry · {comparison.season}
          </p>
          <h2 id="charts-section-heading" className="f1-heading mt-0.5 text-2xl font-bold text-white">
            Progression &amp; Position Charts
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline-red">{codeA}</Badge>
          <span className="font-mono text-[10px] uppercase text-f1-subtle">vs</span>
          <Badge variant="neutral">{codeB}</Badge>
        </div>
      </div>

      <Tabs
        items={items}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as ChartTab)}
        ariaLabel="Comparison charts"
        mountInactive={false}
      />
    </Card>
  );
}
