import { Minus, Trophy } from 'lucide-react';
import { Badge, Card, StatNumber } from '@/components/ui';
import type { CategoryVerdict, DriverComparisonResult } from '@/types';
import { cn } from '@/utils/cn';
import { formatDelta, formatDriverFullName, formatDriverShortCode } from '@/utils/format';

export interface VerdictSummaryPanelProps {
  comparison: DriverComparisonResult;
}

function formatVerdictValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function VerdictCategoryRow({
  verdict,
  codeA,
  codeB,
}: {
  verdict: CategoryVerdict;
  codeA: string;
  codeB: string;
}) {
  const { label, driverAValue, driverBValue, winner, margin, key } = verdict;
  const isH2H = key === 'qualifyingH2H' || key === 'raceH2H';

  return (
    <li
      className={cn(
        'flex flex-col gap-2 rounded-sm border px-3 py-2.5 transition-colors sm:grid sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-3',
        winner === 'driverA'
          ? 'border-f1-red/45 bg-f1-red/[0.06]'
          : winner === 'driverB'
            ? 'border-f1-silver/35 bg-f1-silver/[0.04]'
            : 'border-f1-border bg-f1-surface/70'
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-white">
            {label}
          </span>
          {winner === 'driverA' && <Badge variant="accent">{codeA}</Badge>}
          {winner === 'driverB' && <Badge variant="silver">{codeB}</Badge>}
          {winner === 'tie' && <Badge variant="neutral">Tie</Badge>}
          {winner === 'unavailable' && <Badge variant="partial">Unavailable</Badge>}
        </div>
        {verdict.note && (winner === 'unavailable' || isH2H) && (
          <p className="mt-1 text-[11px] leading-snug text-f1-muted">{verdict.note}</p>
        )}
      </div>

      <div className="tabular-nums-strict flex items-center gap-2 font-mono text-xs text-f1-silver sm:justify-end">
        <span className={cn(winner === 'driverA' ? 'font-bold text-white' : 'text-f1-muted')}>
          {codeA}: {formatVerdictValue(driverAValue)}
        </span>
        <span aria-hidden="true" className="text-f1-border-strong">
          /
        </span>
        <span className={cn(winner === 'driverB' ? 'font-bold text-white' : 'text-f1-muted')}>
          {codeB}: {formatVerdictValue(driverBValue)}
        </span>
      </div>

      <div className="tabular-nums-strict font-mono text-[11px] text-f1-muted sm:min-w-[68px] sm:text-right">
        {winner === 'driverA' || winner === 'driverB' ? `+${formatDelta(margin)}` : '—'}
      </div>
    </li>
  );
}

/**
 * Displays the 7-category verdict summary and overall winner banner.
 * Reuses `comparison.summary` directly without recomputing domain verdicts.
 */
export function VerdictSummaryPanel({ comparison }: VerdictSummaryPanelProps) {
  const { summary, driverA, driverB, season } = comparison;
  const { verdicts, overallWinner, score } = summary;

  const codeA = formatDriverShortCode(driverA);
  const codeB = formatDriverShortCode(driverB);
  const nameA = formatDriverFullName(driverA);
  const nameB = formatDriverFullName(driverB);

  const totalCategories = verdicts.length;
  const comparableCount = score.driverA + score.driverB + score.ties;

  const pctA = totalCategories > 0 ? Math.round((score.driverA / totalCategories) * 100) : 0;
  const pctTie = totalCategories > 0 ? Math.round((score.ties / totalCategories) * 100) : 0;
  const pctB = totalCategories > 0 ? Math.round((score.driverB / totalCategories) * 100) : 0;
  const pctUnavailable = Math.max(0, 100 - pctA - pctTie - pctB);

  const headline =
    overallWinner === 'driverA'
      ? `${nameA} Leads`
      : overallWinner === 'driverB'
        ? `${nameB} Leads`
        : overallWinner === 'tie'
          ? 'All Square'
          : 'Verdict Unavailable';

  const scoreLabel =
    comparableCount > 0
      ? `${codeA} ${score.driverA} – ${score.driverB} ${codeB}`
      : 'No Comparable Categories';

  return (
    <Card
      accent={
        overallWinner === 'driverA'
          ? 'left-red'
          : overallWinner === 'driverB'
            ? 'right-silver'
            : 'top-red'
      }
      aria-labelledby="verdict-summary-heading"
    >
      <div className="flex flex-col gap-4 border-b border-f1-border pb-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-f1-red-text">
              Category Verdict · {season}
            </p>
            <Badge variant="neutral">
              {comparableCount}/{totalCategories} Comparable
            </Badge>
            {score.unavailable > 0 && (
              <Badge variant="partial">{score.unavailable} Unavailable</Badge>
            )}
          </div>
          <h2
            id="verdict-summary-heading"
            className="f1-heading mt-1 flex items-center gap-2 text-2xl font-extrabold text-white sm:text-3xl"
          >
            {overallWinner === 'driverA' || overallWinner === 'driverB' ? (
              <Trophy
                className={cn(
                  'h-5 w-5 flex-none',
                  overallWinner === 'driverA' ? 'text-f1-red' : 'text-f1-silver'
                )}
                aria-hidden="true"
              />
            ) : (
              <Minus className="h-5 w-5 flex-none text-f1-muted" aria-hidden="true" />
            )}
            <span className="truncate">{headline}</span>
          </h2>
          <p className="mt-1 font-mono text-xs text-f1-silver">{scoreLabel}</p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4 md:text-right">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-f1-muted">
              {codeA}
            </p>
            <StatNumber
              value={score.driverA}
              size="lg"
              tone={overallWinner === 'driverA' ? 'red' : 'default'}
              className="mt-0.5"
            />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-f1-muted">
              Ties
            </p>
            <StatNumber value={score.ties} size="lg" tone="default" className="mt-0.5" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-f1-muted">
              {codeB}
            </p>
            <StatNumber
              value={score.driverB}
              size="lg"
              tone={overallWinner === 'driverB' ? 'silver' : 'default'}
              className="mt-0.5"
            />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-f1-muted">
              N/A
            </p>
            <StatNumber
              value={score.unavailable}
              size="lg"
              tone={score.unavailable > 0 ? 'muted' : 'default'}
              className="mt-0.5"
            />
          </div>
        </div>
      </div>

      {/* Proportional 7-category score bar */}
      <div className="mt-4">
        <div
          role="img"
          aria-label={`Verdict breakdown across ${totalCategories} categories: ${codeA} won ${score.driverA}, ${codeB} won ${score.driverB}, ${score.ties} tied, ${score.unavailable} unavailable.`}
          className="flex h-3 w-full overflow-hidden rounded-sm border border-f1-border bg-f1-surface"
        >
          {score.driverA > 0 && (
            <div
              className="h-full bg-f1-red transition-all duration-300"
              style={{ width: `${pctA}%` }}
            />
          )}
          {score.ties > 0 && (
            <div
              className="h-full bg-f1-subtle transition-all duration-300"
              style={{ width: `${pctTie}%` }}
            />
          )}
          {score.driverB > 0 && (
            <div
              className="h-full bg-f1-silver transition-all duration-300"
              style={{ width: `${pctB}%` }}
            />
          )}
          {score.unavailable > 0 && (
            <div
              className="h-full bg-f1-elevated transition-all duration-300"
              style={{ width: `${pctUnavailable}%` }}
            />
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-wider text-f1-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-none bg-f1-red" aria-hidden="true" />
            {codeA} ({score.driverA})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-none bg-f1-subtle" aria-hidden="true" />
            Tied ({score.ties})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-none bg-f1-silver" aria-hidden="true" />
            {codeB} ({score.driverB})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-none border border-f1-border-strong bg-f1-elevated"
              aria-hidden="true"
            />
            Unavailable ({score.unavailable})
          </span>
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2 lg:grid-cols-2" aria-label="Seven-category verdict breakdown">
        {verdicts.map((verdict) => (
          <VerdictCategoryRow
            key={verdict.key}
            verdict={verdict}
            codeA={codeA}
            codeB={codeB}
          />
        ))}
      </ul>

      <p className="mt-4 border-t border-f1-border pt-3 text-xs leading-relaxed text-f1-muted">
        Score totals all <strong className="font-semibold text-white">{totalCategories} categories</strong>{' '}
        ({comparableCount} comparable, {score.unavailable} excluded as unavailable). Categories are
        counted equally and <strong className="font-semibold text-white">may overlap</strong> —
        for example, Championship Points, Grand Prix Wins, Podiums, and Race H2H reflect related
        Grand Prix outcomes, while Pole Positions and Qualifying H2H both stem from qualifying.
      </p>
    </Card>
  );
}
