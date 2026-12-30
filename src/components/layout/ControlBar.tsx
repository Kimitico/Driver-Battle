import { ArrowLeftRight } from 'lucide-react';
import { Card, Select } from '@/components/ui';
import type { DriverSeasonProfile, SeasonOption } from '@/types';
import { formatDriverOptionLabel } from '@/utils/format';

export interface ControlBarProps {
  seasons: SeasonOption[];
  selectedSeason: number | null;
  drivers: DriverSeasonProfile[];
  driverAId: string;
  driverBId: string;
  disabled?: boolean;
  onSeasonChange: (season: number) => void;
  onDriverAChange: (driverId: string) => void;
  onDriverBChange: (driverId: string) => void;
  onSwapDrivers: () => void;
}

export function ControlBar({
  seasons,
  selectedSeason,
  drivers,
  driverAId,
  driverBId,
  disabled = false,
  onSeasonChange,
  onDriverAChange,
  onDriverBChange,
  onSwapDrivers,
}: ControlBarProps) {
  const seasonOptions = seasons.map((s) => ({
    value: String(s.season),
    label: `${s.season} (${s.roundCount} rounds)`,
  }));

  const driverAOptions = drivers.map((d) => ({
    value: d.driver.id,
    label: formatDriverOptionLabel(d),
    disabled: d.driver.id === driverBId,
  }));

  const driverBOptions = drivers.map((d) => ({
    value: d.driver.id,
    label: formatDriverOptionLabel(d),
    disabled: d.driver.id === driverAId,
  }));

  return (
    <Card accent="top-red" className="p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[185px_1fr_auto_1fr] md:items-end">
        <Select
          label="Season"
          accent="neutral"
          value={selectedSeason !== null ? String(selectedSeason) : ''}
          disabled={disabled || seasonOptions.length === 0}
          options={seasonOptions}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (Number.isInteger(parsed)) onSeasonChange(parsed);
          }}
        />

        <Select
          label="Driver A (Red)"
          accent="red"
          value={driverAId}
          placeholder="Select Driver A"
          disabled={disabled || driverAOptions.length === 0}
          options={driverAOptions}
          onChange={(e) => onDriverAChange(e.target.value)}
        />

        <div className="flex justify-center md:justify-start">
          <button
            type="button"
            onClick={onSwapDrivers}
            disabled={disabled || !driverAId || !driverBId || driverAId === driverBId}
            aria-label="Swap Driver A and Driver B"
            title="Swap drivers"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-f1-border bg-f1-surface px-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition-colors duration-150 hover:border-f1-red hover:bg-f1-elevated disabled:cursor-not-allowed disabled:opacity-40 md:w-10 md:px-0"
          >
            <ArrowLeftRight className="h-4 w-4 text-f1-red" aria-hidden="true" />
            <span className="md:hidden">Swap Drivers</span>
          </button>
        </div>

        <Select
          label="Driver B (Silver)"
          accent="silver"
          value={driverBId}
          placeholder="Select Driver B"
          disabled={disabled || driverBOptions.length === 0}
          options={driverBOptions}
          onChange={(e) => onDriverBChange(e.target.value)}
        />
      </div>
    </Card>
  );
}
