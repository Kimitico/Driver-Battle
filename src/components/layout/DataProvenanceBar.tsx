import { Database, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { DataSourceMeta } from '@/types';

export interface DataProvenanceBarProps {
  meta: DataSourceMeta;
}

const ATTRIBUTION_URL = 'https://github.com/jolpica/jolpica-f1';
const REPO_ATTRIBUTION_DOC_URL =
  'https://github.com/Kimitico/Driver-Battle/blob/main/DATA_ATTRIBUTION.md';

export function DataProvenanceBar({ meta }: DataProvenanceBarProps) {
  const statusLabel =
    meta.verificationStatus === 'source-backed'
      ? 'Source-Backed'
      : meta.verificationStatus === 'partial'
        ? 'Partial Coverage'
        : 'Demo Fixture';

  return (
    <aside
      aria-label="Data source provenance"
      className="flex flex-col gap-2 rounded-sm border border-f1-border bg-f1-surface/80 px-4 py-3 text-xs text-f1-muted sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Database className="h-3.5 w-3.5 flex-none text-f1-red" aria-hidden="true" />
        <Badge variant={meta.verificationStatus}>{statusLabel}</Badge>
        <span className="font-medium text-white">{meta.providerName}</span>
        <span aria-hidden="true" className="text-f1-border-strong">
          |
        </span>
        <span>Season {meta.season}</span>
        {meta.isUnofficialSource && (
          <span className="text-f1-muted">
            · Unofficial, community-maintained source (not FIA-affiliated)
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {meta.license && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
            {meta.license}
          </span>
        )}
        <a
          href={meta.sourceUrl ? ATTRIBUTION_URL : REPO_ATTRIBUTION_DOC_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-f1-silver underline decoration-f1-border underline-offset-2 transition-colors hover:text-white hover:decoration-f1-red"
        >
          Attribution
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <a
          href={REPO_ATTRIBUTION_DOC_URL}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-[10px] text-f1-subtle underline decoration-f1-border underline-offset-2 transition-colors hover:text-white"
        >
          DATA_ATTRIBUTION.md
        </a>
      </div>
    </aside>
  );
}
