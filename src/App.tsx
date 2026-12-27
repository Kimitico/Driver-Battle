import { useState } from 'react';
import { Gauge, ShieldAlert } from 'lucide-react';
import {
  Badge,
  Card,
  EmptyState,
  Select,
  Skeleton,
  StatNumber,
  Tabs,
  type TabItem,
} from '@/components/ui';

const SEASON_PREVIEW_OPTIONS = [
  { value: '2024', label: '2024 Season (snapshot pending)' },
  { value: '2025', label: '2025 Season (snapshot pending)' },
];

export default function App() {
  const [selectedSeason, setSelectedSeason] = useState('2024');
  const [activeTab, setActiveTab] = useState('tokens');

  const previewTabs: TabItem[] = [
    {
      id: 'tokens',
      label: 'Design Tokens',
      content: (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { name: 'F1 Red', hex: '#E10600', swatch: 'bg-f1-red' },
            { name: 'Background', hex: '#0B0B0D', swatch: 'bg-f1-bg' },
            { name: 'Secondary', hex: '#15151E', swatch: 'bg-f1-surface' },
            { name: 'Card', hex: '#1C1C22', swatch: 'bg-f1-card' },
            { name: 'Border', hex: '#303038', swatch: 'bg-f1-border' },
            { name: 'Silver', hex: '#E4E4E7', swatch: 'bg-f1-silver' },
          ].map((token) => (
            <Card key={token.name} surface="surface" padded={false} className="overflow-hidden">
              <div className={`h-14 w-full border-b border-f1-border ${token.swatch}`} />
              <div className="p-3">
                <p className="text-xs font-semibold text-white">{token.name}</p>
                <p className="mt-0.5 font-mono text-[11px] text-f1-muted">{token.hex}</p>
              </div>
            </Card>
          ))}
        </div>
      ),
    },
    {
      id: 'primitives',
      label: 'UI Primitives',
      content: (
        <div className="grid gap-4 md:grid-cols-2">
          <Card accent="left-red">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-f1-muted">
              Slot A — F1 Red Accent
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-6">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-f1-muted">Zero Value</p>
                <StatNumber value={0} size="lg" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-f1-muted">Missing (Null)</p>
                <StatNumber
                  value={null}
                  size="lg"
                  unavailableTitle="Not recorded in dataset"
                />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-f1-muted">Numeric Format</p>
                <StatNumber value={12.5} decimals={1} suffix="pts" size="lg" tone="red" />
              </div>
            </div>
          </Card>

          <Card accent="right-silver">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-f1-muted">
              Provenance & Status Badges
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="source-backed">Source-Backed</Badge>
              <Badge variant="partial">Partial Data</Badge>
              <Badge variant="demo">Demo Data</Badge>
              <Badge variant="accent">Winner</Badge>
              <Badge variant="silver">Slot B</Badge>
              <Badge variant="outline-red">DNF</Badge>
              <Badge variant="neutral">Excluded</Badge>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </Card>
        </div>
      ),
    },
    {
      id: 'states',
      label: 'Empty States',
      content: (
        <EmptyState
          icon={<ShieldAlert className="h-7 w-7" />}
          title="Historical Snapshots Not Loaded Yet"
          description="This Milestone 1 shell verifies the red-and-black design system and UI primitives only. Real Jolpica F1 snapshots for 2024 and 2025 will be added in Milestone 2."
        />
      ),
    },
  ];

  return (
    <div className="min-h-screen text-white">
      <header className="border-b border-f1-border bg-f1-surface/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-sm bg-f1-red text-white shadow-red-glow"
            >
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <h1 className="f1-heading text-2xl font-extrabold leading-none tracking-wide text-white">
                Driver <span className="text-f1-red">Battle</span>
              </h1>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-f1-muted">
                Milestone 1 · Design System Foundation
              </p>
            </div>
          </div>

          <Badge variant="demo">No Data Loaded — Shell Only</Badge>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <Card accent="top-red" className="grid gap-4 md:grid-cols-[1fr_280px] md:items-end">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-f1-red">
              System Check
            </p>
            <h2 className="f1-heading mt-1 text-3xl font-bold text-white sm:text-4xl">
              Red &amp; Carbon Telemetry Interface
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-f1-muted">
              Base layout, strict F1 Red / Carbon Black palette, accessible controls, and
              null-safe numerical primitives. No historical Formula 1 figures are shown prior
              to Milestone 2 snapshot generation.
            </p>
          </div>
          <Select
            label="Season Target"
            accent="red"
            value={selectedSeason}
            onChange={(e) => setSelectedSeason(e.target.value)}
            options={SEASON_PREVIEW_OPTIONS}
          />
        </Card>

        <Card surface="surface">
          <Tabs
            ariaLabel="Foundation preview sections"
            items={previewTabs}
            activeId={activeTab}
            onChange={setActiveTab}
          />
        </Card>
      </main>
    </div>
  );
}
