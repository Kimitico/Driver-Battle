import { useState } from 'react';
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
import type { RoundPositionPoint } from '@/types';
import { cn } from '@/utils/cn';
import { ChartTooltip } from './ChartTooltip';

export type PositionChartMode = 'race' | 'qualifying';

export interface PositionComparisonChartProps {
  raceData: RoundPositionPoint[];
  qualifyingData: RoundPositionPoint[];
  codeA: string;
  codeB: string;
  season: number;
}

/**
 * Round-by-round finishing / qualifying position comparison chart with
 * a Race / Qualifying mode switch.
 *
 * Axes are reversed so P1 appears at the top. `connectNulls={false}` is
 * strictly preserved across DNF, DSQ, DNS, WD, and absent rounds.
 */
export function PositionComparisonChart({
  raceData,
  qualifyingData,
  codeA,
  codeB,
  season,
}: PositionComparisonChartProps) {
  const [mode, setMode] = useState<PositionChartMode>('race');
  const data = mode === 'race' ? raceData : qualifyingData;

  const observedPositions = data.flatMap((p) =>
    [p.driverAPosition, p.driverBPosition].filter(
      (v): v is number => typeof v === 'number' && Number.isFinite(v)
    )
  );

  const hasAnyPosition = observedPositions.length > 0;
  const maxPos = hasAnyPosition ? Math.max(20, ...observedPositions) : 20;
  const ticks = [1, 5, 10, 15, 20];
  if (maxPos > 20) ticks.push(maxPos);

  const gapCountA = data.filter((p) => p.driverAPosition === null).length;
  const gapCountB = data.filter((p) => p.driverBPosition === null).length;
  const sessionLabel = mode === 'race' ? 'Race Finish' : 'Qualifying Classification';

  const bestA = data
    .map((p) => p.driverAPosition)
    .filter((v): v is number => v !== null);
  const bestB = data
    .map((p) => p.driverBPosition)
    .filter((v): v is number => v !== null);

  const summaryText =
    `${sessionLabel} positions for ${season} (${codeA} vs ${codeB}), reversed axis with P1 at the top. ` +
    `${codeA}: ${bestA.length} classified round(s)` +
    (bestA.length > 0 ? ` (best P${Math.min(...bestA)})` : '') +
    (gapCountA > 0 ? `, ${gapCountA} gap(s)` : '') +
    `. ${codeB}: ${bestB.length} classified round(s)` +
    (bestB.length > 0 ? ` (best P${Math.min(...bestB)})` : '') +
    (gapCountB > 0 ? `, ${gapCountB} gap(s)` : '') +
    '. DNF, DSQ, DNS, WD, and absent rounds appear as gaps.';

  return (
    <figure className="w-full" aria-label={`${sessionLabel} position chart for ${codeA} vs ${codeB}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Position chart session mode"
          className="inline-flex rounded-sm border border-f1-border bg-f1-surface p-0.5"
        >
          {(
            [
              { id: 'race', label: 'Race' },
              { id: 'qualifying', label: 'Qualifying' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={mode === item.id}
              onClick={() => setMode(item.id)}
              className={cn(
                'rounded-sm px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors',
                mode === item.id
                  ? 'bg-f1-red text-white'
                  : 'text-f1-muted hover:text-white'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-[10px] uppercase tracking-wider text-f1-muted">
          P1 at top · Gaps preserved ({codeA}: {gapCountA}, {codeB}: {gapCountB})
        </span>
      </div>

      {!hasAnyPosition ? (
        <EmptyState
          title={`${sessionLabel} Data Unavailable`}
          description={`No classified ${mode} positions are available for ${codeA} or ${codeB} in ${season}.`}
        />
      ) : (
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
                reversed
                domain={[1, maxPos]}
                ticks={ticks}
                allowDecimals={false}
                tickFormatter={(v) => `P${v}`}
                stroke="#71717A"
                tick={{ fill: '#A1A1AA', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickLine={{ stroke: '#303038' }}
                width={44}
                label={{
                  value: 'Position',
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
                    keyA="driverAPosition"
                    keyB="driverBPosition"
                    formatValue={(v) => `P${v}`}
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
                type="linear"
                dataKey="driverAPosition"
                name={codeA}
                stroke="#E10600"
                strokeWidth={2.3}
                dot={{ r: 3, fill: '#E10600', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#E10600', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                type="linear"
                dataKey="driverBPosition"
                name={codeB}
                stroke="#E4E4E7"
                strokeWidth={2.1}
                dot={{ r: 3, fill: '#E4E4E7', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#E4E4E7', stroke: '#0B0B0D', strokeWidth: 1.5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <figcaption className="mt-2 text-xs leading-relaxed text-f1-subtle">
        {summaryText}
      </figcaption>
    </figure>
  );
}
