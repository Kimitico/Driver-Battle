import { lazy, Suspense } from 'react';
import { AlertTriangle, Info, RefreshCw } from 'lucide-react';
import { Card, EmptyState, ErrorBoundary, Skeleton } from '@/components/ui';
import { DriverProfileCard } from '@/components/driver/DriverProfileCard';
import { ControlBar } from '@/components/layout/ControlBar';
import { DataProvenanceBar } from '@/components/layout/DataProvenanceBar';
import { Header } from '@/components/layout/Header';
import { HeadToHeadPanel } from '@/components/stats/HeadToHeadPanel';
import { RoundAuditTable } from '@/components/stats/RoundAuditTable';
import { SeasonStatsPanel } from '@/components/stats/SeasonStatsPanel';
import { VerdictSummaryPanel } from '@/components/stats/VerdictSummaryPanel';
import type { F1DataProvider } from '@/data';
import { useDriverBattle } from '@/hooks/useDriverBattle';
import { formatDriverShortCode } from '@/utils/format';

const ChartsSection = lazy(() => import('@/components/charts/ChartsSection'));

export interface BattlePageProps {
  provider: F1DataProvider;
}

export function BattlePage({ provider }: BattlePageProps) {
  const {
    seasons,
    selectedSeason,
    dataset,
    drivers,
    driverAId,
    driverBId,
    comparison,
    loading,
    error,
    notice,
    setSeason,
    setDriverA,
    setDriverB,
    swapDrivers,
    retry,
  } = useDriverBattle(provider);

  return (
    <div className="min-h-screen text-white">
      <Header season={selectedSeason} meta={dataset?.meta ?? null} />

      <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8">
        <ControlBar
          seasons={seasons}
          selectedSeason={selectedSeason}
          drivers={drivers}
          driverAId={driverAId}
          driverBId={driverBId}
          disabled={loading}
          onSeasonChange={setSeason}
          onDriverAChange={setDriverA}
          onDriverBChange={setDriverB}
          onSwapDrivers={swapDrivers}
        />

        {notice && !error && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-sm border border-f1-border-strong bg-f1-surface px-4 py-2.5 text-xs text-f1-silver"
          >
            <Info className="mt-0.5 h-3.5 w-3.5 flex-none text-f1-red" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {dataset && <DataProvenanceBar meta={dataset.meta} />}

        {error && (
          <EmptyState
            icon={<AlertTriangle className="h-7 w-7" />}
            title="Unable to Load Comparison Data"
            description={error}
            action={
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-2 rounded-sm border border-f1-red bg-f1-red px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-f1-red-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            }
          />
        )}

        {!error && loading && (
          <div aria-busy="true" aria-label="Loading season comparison" className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
            </div>
            <Skeleton className="h-80 w-full" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-60 w-full" />
              <Skeleton className="h-60 w-full" />
            </div>
          </div>
        )}

        {!error && !loading && !comparison && (
          <Card surface="surface">
            <EmptyState
              title="Select Two Distinct Drivers"
              description="Choose two different drivers from the selected season to view profile cards, season statistics, and head-to-head comparisons."
            />
          </Card>
        )}

        {!error && !loading && comparison && (
          <>
            <section
              aria-label="Driver profiles"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <DriverProfileCard profile={comparison.driverA} side="left" />
              <DriverProfileCard profile={comparison.driverB} side="right" />
            </section>

            <section aria-label="Category winner summary">
              <VerdictSummaryPanel comparison={comparison} />
            </section>

            <section aria-label="Season statistics comparison">
              <SeasonStatsPanel comparison={comparison} />
            </section>

            <section
              aria-label="Head-to-head comparisons"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <HeadToHeadPanel
                title="Qualifying H2H"
                h2h={comparison.qualifyingH2H}
                driverACode={formatDriverShortCode(comparison.driverA)}
                driverBCode={formatDriverShortCode(comparison.driverB)}
              />
              <HeadToHeadPanel
                title="Race H2H"
                h2h={comparison.raceH2H}
                driverACode={formatDriverShortCode(comparison.driverA)}
                driverBCode={formatDriverShortCode(comparison.driverB)}
              />
            </section>

            <section aria-label="Comparison charts">
              <ErrorBoundary
                title="Charts Unavailable"
                description="Unable to render the interactive charts. Try again to reload them."
              >
                <Suspense
                  fallback={
                    <div aria-busy="true" aria-label="Loading charts">
                      <Skeleton className="h-[420px] w-full" />
                    </div>
                  }
                >
                  <ChartsSection comparison={comparison} />
                </Suspense>
              </ErrorBoundary>
            </section>

            <section aria-label="Round-by-round audit table">
              <RoundAuditTable comparison={comparison} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
