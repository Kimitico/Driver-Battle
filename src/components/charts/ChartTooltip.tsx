export interface TooltipEntry {
  dataKey?: string | number;
  name?: string;
  value?: number | string | null;
  color?: string;
  payload?: {
    round?: number;
    raceName?: string;
    date?: string;
  };
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  codeA: string;
  codeB: string;
  keyA: string;
  keyB: string;
  formatValue: (value: number) => string;
}

/**
 * Custom F1 red/carbon-black tooltip for Recharts line charts.
 * Always displays both drivers and explicitly marks `null` values as Unavailable
 * rather than omitting or turning them into 0.
 */
export function ChartTooltip({
  active,
  payload,
  codeA,
  codeB,
  keyA,
  keyB,
  formatValue,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const firstPayload = payload[0]?.payload;
  const row = firstPayload as Record<string, unknown> | undefined;
  const valA = typeof row?.[keyA] === 'number' && Number.isFinite(row[keyA]) ? (row[keyA] as number) : null;
  const valB = typeof row?.[keyB] === 'number' && Number.isFinite(row[keyB]) ? (row[keyB] as number) : null;

  return (
    <div className="min-w-[180px] rounded-sm border border-f1-border-strong bg-f1-surface/95 px-3 py-2.5 text-xs shadow-lg">
      <div className="border-b border-f1-border pb-1.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-f1-red-text">
          Round {firstPayload?.round ?? '—'}
        </p>
        <p className="mt-0.5 font-medium text-white">{firstPayload?.raceName ?? 'Grand Prix'}</p>
        {firstPayload?.date && (
          <p className="tabular-nums-strict font-mono text-[10px] text-f1-subtle">
            {firstPayload.date}
          </p>
        )}
      </div>

      <dl className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <dt className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-white">
            <span className="h-2 w-2 rounded-none bg-f1-red" aria-hidden="true" />
            {codeA}
          </dt>
          <dd className="tabular-nums-strict font-mono text-[11px] text-white">
            {valA !== null ? formatValue(valA) : <span className="text-f1-subtle">Unavailable</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-f1-silver">
            <span className="h-2 w-2 rounded-none bg-f1-silver" aria-hidden="true" />
            {codeB}
          </dt>
          <dd className="tabular-nums-strict font-mono text-[11px] text-f1-silver">
            {valB !== null ? formatValue(valB) : <span className="text-f1-subtle">Unavailable</span>}
          </dd>
        </div>
      </dl>
    </div>
  );
}
