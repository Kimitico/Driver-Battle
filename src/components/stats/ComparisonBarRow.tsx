import { Badge, StatNumber } from '@/components/ui';
import type { CategoryVerdict } from '@/types';
import { cn } from '@/utils/cn';
import { formatDelta } from '@/utils/format';

export interface ComparisonBarRowProps {
  verdict: CategoryVerdict;
  driverACode: string;
  driverBCode: string;
}

export function ComparisonBarRow({
  verdict,
  driverACode,
  driverBCode,
}: ComparisonBarRowProps) {
  const { driverAValue, driverBValue, winner, margin, label } = verdict;

  const bothNumeric =
    typeof driverAValue === 'number' &&
    Number.isFinite(driverAValue) &&
    typeof driverBValue === 'number' &&
    Number.isFinite(driverBValue);

  const maxVal = bothNumeric ? Math.max(driverAValue, driverBValue, 0) : 0;
  const pctA = bothNumeric && maxVal > 0 ? Math.round((driverAValue / maxVal) * 100) : 0;
  const pctB = bothNumeric && maxVal > 0 ? Math.round((driverBValue / maxVal) * 100) : 0;

  return (
    <div className="border-b border-f1-border py-4 last:border-b-0">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex flex-col items-start gap-1">
          <StatNumber
            value={driverAValue}
            size="lg"
            tone={winner === 'driverA' ? 'red' : 'default'}
            unavailableLabel="N/A"
            unavailableTitle={`${label} unavailable for ${driverACode}`}
          />
          {winner === 'driverA' && <Badge variant="accent">{driverACode} Leads</Badge>}
        </div>

        <div className="flex min-w-[116px] flex-col items-center text-center sm:min-w-[160px]">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-f1-muted">
            {label}
          </span>
          <div className="mt-1.5">
            {winner === 'tie' && <Badge variant="neutral">Tie · 0</Badge>}
            {winner === 'unavailable' && <Badge variant="partial">N/A</Badge>}
            {(winner === 'driverA' || winner === 'driverB') && (
              <span className="tabular-nums-strict font-mono text-xs font-semibold text-f1-silver">
                +{formatDelta(margin)} diff
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 text-right">
          <StatNumber
            value={driverBValue}
            size="lg"
            tone={winner === 'driverB' ? 'silver' : 'default'}
            unavailableLabel="N/A"
            unavailableTitle={`${label} unavailable for ${driverBCode}`}
          />
          {winner === 'driverB' && <Badge variant="silver">{driverBCode} Leads</Badge>}
        </div>
      </div>

      {/* Symmetrical split progress bars */}
      <div className="mt-3 grid grid-cols-2 gap-1.5" aria-hidden="true">
        <div className="flex h-1.5 justify-end overflow-hidden bg-f1-surface">
          <div
            className={cn(
              'h-full transition-all duration-300',
              winner === 'driverA' ? 'bg-f1-red' : 'bg-f1-red/45'
            )}
            style={{ width: `${pctA}%` }}
          />
        </div>
        <div className="flex h-1.5 justify-start overflow-hidden bg-f1-surface">
          <div
            className={cn(
              'h-full transition-all duration-300',
              winner === 'driverB' ? 'bg-f1-silver' : 'bg-f1-silver/40'
            )}
            style={{ width: `${pctB}%` }}
          />
        </div>
      </div>
    </div>
  );
}
