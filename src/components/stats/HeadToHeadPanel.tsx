import { Badge, Card, StatNumber } from '@/components/ui';
import type { H2HResult } from '@/types';
import { cn } from '@/utils/cn';

export interface HeadToHeadPanelProps {
  title: string;
  h2h: H2HResult;
  driverACode: string;
  driverBCode: string;
}

export function HeadToHeadPanel({
  title,
  h2h,
  driverACode,
  driverBCode,
}: HeadToHeadPanelProps) {
  const {
    available,
    driverAWins,
    driverBWins,
    ties,
    sharedRounds,
    excludedRounds,
    totalSeasonRounds,
    ruleSummary,
  } = h2h;

  const pctA = sharedRounds > 0 ? Math.round((driverAWins / sharedRounds) * 100) : 0;
  const pctTie = sharedRounds > 0 ? Math.round((ties / sharedRounds) * 100) : 0;
  const pctB = sharedRounds > 0 ? Math.max(0, 100 - pctA - pctTie) : 0;

  const coveragePct =
    totalSeasonRounds > 0 ? Math.round((sharedRounds / totalSeasonRounds) * 100) : 0;

  const headingId = `h2h-${h2h.category}-heading`;

  return (
    <Card
      surface="card"
      accent="none"
      className="flex h-full flex-col"
      aria-labelledby={headingId}
    >
      <div className="flex items-center justify-between gap-2 border-b border-f1-border pb-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-f1-muted">
            Shared Sessions Only
          </p>
          <h3 id={headingId} className="f1-heading mt-0.5 text-xl font-bold text-white">
            {title}
          </h3>
        </div>
        <Badge variant={available && sharedRounds > 0 ? 'neutral' : 'partial'}>
          {!available
            ? 'Unavailable'
            : sharedRounds === 0
              ? 'No Shared Rounds'
              : `${sharedRounds}/${totalSeasonRounds} Rounds (${coveragePct}%)`}
        </Badge>
      </div>

      {!available ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-f1-muted">
            Session Data Unavailable
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-f1-subtle">{ruleSummary}</p>
        </div>
      ) : sharedRounds === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-f1-silver">
            No Comparable Rounds
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-f1-muted">
            These drivers did not share any eligible {h2h.category} sessions this season
            ({excludedRounds} excluded).
          </p>
          <dl className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-f1-border pt-3 text-center text-xs">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Shared
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-white">0</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Ties
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-f1-muted">—</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Excluded
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-white">
                {excludedRounds}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <>
          <div className="my-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-f1-muted">
                {driverACode} Wins
              </p>
              <StatNumber
                value={driverAWins}
                size="xl"
                tone={driverAWins > driverBWins ? 'red' : 'default'}
                className="mt-1"
              />
            </div>

            <div className="flex flex-col items-center px-2">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-f1-subtle">
                —
              </span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-f1-muted">
                {ties} {ties === 1 ? 'Tie' : 'Ties'}
              </span>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-f1-muted">
                {driverBCode} Wins
              </p>
              <StatNumber
                value={driverBWins}
                size="xl"
                tone={driverBWins > driverAWins ? 'silver' : 'default'}
                className="mt-1"
              />
            </div>
          </div>

          {/* Proportional H2H split bar */}
          <div
            className="flex h-2 w-full overflow-hidden rounded-sm border border-f1-border bg-f1-surface"
            aria-hidden="true"
          >
            {sharedRounds > 0 ? (
              <>
                <div
                  className={cn(
                    'h-full transition-all duration-300',
                    driverAWins >= driverBWins ? 'bg-f1-red' : 'bg-f1-red/50'
                  )}
                  style={{ width: `${pctA}%` }}
                />
                {ties > 0 && (
                  <div
                    className="h-full bg-f1-subtle/60 transition-all duration-300"
                    style={{ width: `${pctTie}%` }}
                  />
                )}
                <div
                  className={cn(
                    'h-full transition-all duration-300',
                    driverBWins >= driverAWins ? 'bg-f1-silver' : 'bg-f1-silver/45'
                  )}
                  style={{ width: `${pctB}%` }}
                />
              </>
            ) : (
              <div className="h-full w-full bg-f1-elevated" />
            )}
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-f1-border pt-3 text-center text-xs">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Shared
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-white">
                {sharedRounds}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Ties
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-white">
                {ties}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Excluded
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-semibold text-white">
                {excludedRounds}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-xs leading-relaxed text-f1-muted">{ruleSummary}</p>
        </>
      )}
    </Card>
  );
}
