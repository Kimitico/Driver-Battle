import { useMemo, useState } from 'react';
import { Badge, Card, EmptyState, Tabs, type TabItem } from '@/components/ui';
import type { DriverComparisonResult, H2HResult, H2HRoundDetail } from '@/types';
import { cn } from '@/utils/cn';
import { formatDriverShortCode, formatRoundReason } from '@/utils/format';

export interface RoundAuditTableProps {
  comparison: DriverComparisonResult;
}

type SessionTab = 'race' | 'qualifying';
type RoundFilter = 'all' | 'included' | 'excluded' | 'tie';

function getOutcomeBadge(
  detail: H2HRoundDetail,
  codeA: string,
  codeB: string
): { label: string; variant: 'accent' | 'silver' | 'neutral' | 'partial' } {
  if (detail.outcome === 'driverA') return { label: codeA, variant: 'accent' };
  if (detail.outcome === 'driverB') return { label: codeB, variant: 'silver' };
  if (detail.outcome === 'tie') return { label: 'Tie', variant: 'neutral' };
  return { label: 'Excluded', variant: 'partial' };
}

function AuditTableBody({
  h2h,
  codeA,
  codeB,
  filter,
}: {
  h2h: H2HResult;
  codeA: string;
  codeB: string;
  filter: RoundFilter;
}) {
  const filteredRounds = useMemo(() => {
    if (filter === 'all') return h2h.rounds;
    if (filter === 'included') return h2h.rounds.filter((r) => r.included);
    if (filter === 'excluded') return h2h.rounds.filter((r) => !r.included);
    return h2h.rounds.filter((r) => r.outcome === 'tie');
  }, [h2h.rounds, filter]);

  if (!h2h.available || h2h.rounds.length === 0) {
    return (
      <EmptyState
        title="No Round Records Available"
        description={h2h.ruleSummary}
      />
    );
  }

  if (filteredRounds.length === 0) {
    return (
      <EmptyState
        title="No Rounds Match This Filter"
        description={`No ${h2h.category} rounds match the selected "${filter}" filter for ${codeA} vs ${codeB}.`}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-sm border border-f1-border">
      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
        <caption className="sr-only">
          Round-by-round {h2h.category} head-to-head audit for {codeA} versus {codeB}.
        </caption>
        <thead className="border-b border-f1-border bg-f1-surface font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-f1-muted">
          <tr>
            <th scope="col" className="px-3 py-2.5">
              Rd
            </th>
            <th scope="col" className="px-3 py-2.5">
              Grand Prix
            </th>
            <th scope="col" className="px-3 py-2.5">
              {codeA}
            </th>
            <th scope="col" className="px-3 py-2.5">
              {codeB}
            </th>
            <th scope="col" className="px-3 py-2.5">
              Result
            </th>
            <th scope="col" className="px-3 py-2.5">
              Explanation
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-f1-border/70">
          {filteredRounds.map((detail) => {
            const badge = getOutcomeBadge(detail, codeA, codeB);
            const formattedReason = formatRoundReason(detail.reason, codeA, codeB);

            return (
              <tr
                key={`${h2h.category}-${detail.round}`}
                className={cn(
                  'transition-colors hover:bg-f1-elevated/60',
                  !detail.included && 'bg-f1-surface/40 text-f1-muted',
                  detail.outcome === 'driverA' && 'bg-f1-red/[0.04]',
                  detail.outcome === 'driverB' && 'bg-f1-silver/[0.03]'
                )}
              >
                <td className="tabular-nums-strict whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-f1-silver">
                  R{detail.round}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <div className="font-medium text-white">{detail.raceName}</div>
                  {detail.date && (
                    <div className="tabular-nums-strict font-mono text-[10px] text-f1-subtle">
                      {detail.date}
                    </div>
                  )}
                </td>
                <td
                  className={cn(
                    'tabular-nums-strict whitespace-nowrap px-3 py-2.5 font-mono',
                    detail.outcome === 'driverA' ? 'font-bold text-white' : 'text-f1-silver'
                  )}
                >
                  {detail.driverAValue}
                </td>
                <td
                  className={cn(
                    'tabular-nums-strict whitespace-nowrap px-3 py-2.5 font-mono',
                    detail.outcome === 'driverB' ? 'font-bold text-white' : 'text-f1-silver'
                  )}
                >
                  {detail.driverBValue}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </td>
                <td className="min-w-[210px] px-3 py-2.5 leading-relaxed text-f1-silver">
                  {formattedReason}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Transparent round-by-round audit table for Race and Qualifying H2H comparisons.
 * Reuses `comparison.raceH2H` and `comparison.qualifyingH2H` directly and substitutes
 * actual driver codes into round explanations.
 */
export function RoundAuditTable({ comparison }: RoundAuditTableProps) {
  const [session, setSession] = useState<SessionTab>('race');
  const [filter, setFilter] = useState<RoundFilter>('all');

  const codeA = formatDriverShortCode(comparison.driverA);
  const codeB = formatDriverShortCode(comparison.driverB);
  const activeH2H = session === 'race' ? comparison.raceH2H : comparison.qualifyingH2H;

  const filterCounts = useMemo(
    () => ({
      all: activeH2H.rounds.length,
      included: activeH2H.rounds.filter((r) => r.included).length,
      excluded: activeH2H.rounds.filter((r) => !r.included).length,
      tie: activeH2H.rounds.filter((r) => r.outcome === 'tie').length,
    }),
    [activeH2H.rounds]
  );

  const filterControls = (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div
        role="group"
        aria-label="Filter rounds by outcome"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(
          [
            { id: 'all', label: `All (${filterCounts.all})` },
            { id: 'included', label: `Included (${filterCounts.included})` },
            { id: 'excluded', label: `Excluded (${filterCounts.excluded})` },
            { id: 'tie', label: `Ties (${filterCounts.tie})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={cn(
              'rounded-sm border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors',
              filter === item.id
                ? 'border-f1-red bg-f1-red text-white'
                : 'border-f1-border bg-f1-surface text-f1-muted hover:border-f1-border-strong hover:text-white'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <span className="font-mono text-[10px] text-f1-subtle sm:hidden">
        Swipe table horizontally →
      </span>
    </div>
  );

  const tabItems: TabItem[] = [
    {
      id: 'race',
      label: `Race H2H (${comparison.raceH2H.sharedRounds}/${comparison.raceH2H.totalSeasonRounds})`,
      content: (
        <>
          {filterControls}
          <AuditTableBody
            h2h={comparison.raceH2H}
            codeA={codeA}
            codeB={codeB}
            filter={filter}
          />
          <p className="mt-3 text-xs leading-relaxed text-f1-muted">
            {comparison.raceH2H.ruleSummary}
          </p>
        </>
      ),
    },
    {
      id: 'qualifying',
      label: `Qualifying H2H (${comparison.qualifyingH2H.sharedRounds}/${comparison.qualifyingH2H.totalSeasonRounds})`,
      content: (
        <>
          {filterControls}
          <AuditTableBody
            h2h={comparison.qualifyingH2H}
            codeA={codeA}
            codeB={codeB}
            filter={filter}
          />
          <p className="mt-3 text-xs leading-relaxed text-f1-muted">
            {comparison.qualifyingH2H.ruleSummary}
          </p>
        </>
      ),
    },
  ];

  return (
    <Card accent="top-red" aria-labelledby="round-audit-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-f1-red-text">
            Transparency Log · {comparison.season}
          </p>
          <h2 id="round-audit-heading" className="f1-heading mt-0.5 text-2xl font-bold text-white">
            Round-by-Round Audit
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline-red">{codeA}</Badge>
          <span className="font-mono text-[10px] uppercase text-f1-subtle">vs</span>
          <Badge variant="neutral">{codeB}</Badge>
        </div>
      </div>

      <Tabs
        items={tabItems}
        activeId={session}
        onChange={(id) => {
          setSession(id as SessionTab);
          setFilter('all');
        }}
        ariaLabel="Round audit session type"
        mountInactive={false}
      />
    </Card>
  );
}
