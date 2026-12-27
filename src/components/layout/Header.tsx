import { Gauge } from 'lucide-react';
import { Badge, type BadgeVariant } from '@/components/ui';
import type { DataSourceMeta } from '@/types';

export interface HeaderProps {
  season: number | null;
  meta: DataSourceMeta | null;
}

const PROVENANCE_LABELS: Record<DataSourceMeta['verificationStatus'], string> = {
  'source-backed': 'Source-Backed',
  partial: 'Partial Data',
  demo: 'Demo Data',
};

export function Header({ season, meta }: HeaderProps) {
  const variant: BadgeVariant = meta?.verificationStatus ?? 'neutral';

  return (
    <header className="border-b border-f1-border bg-f1-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 flex-none items-center justify-center rounded-sm bg-f1-red text-white shadow-red-glow"
          >
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <h1 className="f1-heading text-2xl font-extrabold leading-none tracking-wide text-white">
              Driver <span className="text-f1-red">Battle</span>
            </h1>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-f1-muted">
              Formula 1 Head-to-Head Comparison
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {season !== null && (
            <Badge variant="neutral">{season} Season</Badge>
          )}
          {meta && (
            <Badge variant={variant}>
              {PROVENANCE_LABELS[meta.verificationStatus]}
            </Badge>
          )}
        </div>
      </div>
    </header>
  );
}
