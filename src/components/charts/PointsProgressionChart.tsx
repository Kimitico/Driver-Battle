import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/ui';
import type { PointsProgressionPoint } from '@/types';
import { ChartTooltip } from './ChartTooltip';

export interface PointsProgressionChartProps {
  data: PointsProgressionPoint[];
  codeA: string;
  codeB: string;
  season: number;
}

function getLastNumeric(
  data: PointsProgressionPoint[],
  key: 'driverAPoints' | 'driverBPoints'
): number | null {
  for (let i = data.length - 1; i >= 0; i -= 1) {
    const val = data[i]?.[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
  }
  return null;
}

/**
 * Cumulative championship points progression chart.
 * Reuses `comparison.charts.pointsProgression` directly and keeps
 * `connectNulls={false}` so gaps for unavailable/absent rounds are never bridged.
 */
export function PointsProgressionChart({
  data,
  codeA,
  codeB,
  season,
}: PointsProgressionChartProps) {
  const hasAnyPoint = data.some(
    (p) => p.driverAPoints !== null || p.driverBPoints !== null
  );

  if (!hasAnyPoint) {
    return (
      <EmptyState
        title="Points Progression Unavailable"
        description="No cumulative points data is available for the selected drivers in this season."
      />
    );
  }

  const gapCountA = data.filter((p) => p.driverAPoints === null).length;
  const gapCountB = data.filter((p) => p.driverBPoints === null).length;
  const finalA = getLastNumeric(data, 'driverAPoints');
  const finalB = getLastNumeric(data, 'driverBPoints');

  const summaryText =
    `Cumulative points progression for ${season} (${codeA} vs ${codeB}). ` +
    `${codeA} latest total: ${finalA !== null ? `${finalA} pts` : 'unavailable'}` +
    (gapCountA > 0 ? ` (${gapCountA} round gap(s))` : '') +
    `. ${codeB} latest total: ${finalB !== null ? `${finalB} pts` : 'unavailable'}` +
    (gapCountB > 0 ? ` (${gapCountB} round gap(s))` : '') +
    '. Missing or non-participating rounds remain disconnected gaps.';

  return (
    <figure className="w-full" aria-label={`Points progression chart for ${codeA} vs ${codeB}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-f1-muted">
        <span>Cumulative championship points per round (includes Sprint points when applicable).</span>
        {(gapCountA > 0 || gapCountB > 0) && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-f1-silver">
            Gaps preserved · {codeA}: {gapCountA} · {codeB}: {gapCountB}
          </span>
        )}
      </div>

      <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 16 }}>
            <CartesianGrid stroke="#303038" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="round"
              tickFormatter={(v) => `R${v}`}
              stroke="#71717A"
              tick={{ fill: '#A1A1AA', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={{ stroke: '#303038' }}
              label={{
                value: 'Round',
                position: 'insideBottom',
                offset: -10,
                fill: '#71717A',
                fontSize: 11,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />
            <YAxis
              stroke="#71717A"
              tick={{ fill: '#A1A1AA', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={{ stroke: '#303038' }}
              width={44}
              label={{
                value: 'Points',
                angle: -90,
                position: 'insideLeft',
                offset: 10,
                fill: '#71717A',
                fontSize: 11,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />
            <Tooltip
              cursor={{ stroke: '#44444F', strokeDasharray: '3 3' }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  payload={props.payload as never}
                  codeA={codeA}
                  codeB={codeB}
                  keyA="driverAPoints"
                  keyB="driverBPoints"
                  formatValue={(v) => `${Number.isInteger(v) ? v : v.toFixed(1)} pts`}
                />
              )}
            />
            <Legend
              verticalAlign="top"
              height={28}
              wrapperStyle={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '11px',
                color: '#E4E4E7',
              }}
            />
            <Line
              type="monotone"
              dataKey="driverAPoints"
              name={codeA}
              stroke="#E10600"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: '#E10600', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#E10600', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="driverBPoints"
              name={codeB}
              stroke="#E4E4E7"
              strokeWidth={2.2}
              dot={{ r: 2.5, fill: '#E4E4E7', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#E4E4E7', stroke: '#0B0B0D', strokeWidth: 1.5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="mt-2 text-xs leading-relaxed text-f1-subtle">
        {summaryText}
      </figcaption>
    </figure>
  );
}
