import { cn } from '@/utils/cn';

export type StatSize = 'sm' | 'md' | 'lg' | 'xl';
export type StatTone = 'default' | 'muted' | 'red' | 'silver';

export interface StatNumberProps {
  value: number | null | undefined;
  decimals?: number;
  suffix?: string;
  size?: StatSize;
  tone?: StatTone;
  unavailableLabel?: string;
  unavailableTitle?: string;
  className?: string;
}

const sizeClasses: Record<StatSize, string> = {
  sm: 'text-lg font-semibold leading-none',
  md: 'text-2xl font-bold leading-none',
  lg: 'text-4xl font-bold leading-none tracking-tight',
  xl: 'text-5xl sm:text-6xl font-extrabold leading-none tracking-tight',
};

const toneClasses: Record<StatTone, string> = {
  default: 'text-white',
  muted: 'text-f1-muted',
  red: 'text-f1-red',
  silver: 'text-f1-silver',
};

export function StatNumber({
  value,
  decimals = 0,
  suffix = '',
  size = 'lg',
  tone = 'default',
  unavailableLabel = '—',
  unavailableTitle = 'Data unavailable',
  className,
}: StatNumberProps) {
  const isAvailable =
    typeof value === 'number' && Number.isFinite(value);

  if (!isAvailable) {
    return (
      <span
        className={cn(
          'tabular-nums-strict inline-block font-display text-f1-subtle',
          sizeClasses[size],
          className
        )}
        title={unavailableTitle}
        aria-label={unavailableTitle}
      >
        {unavailableLabel}
      </span>
    );
  }

  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : Number.isInteger(value)
        ? value.toLocaleString('en-US')
        : value.toLocaleString('en-US', { maximumFractionDigits: 2 });

  return (
    <span
      className={cn(
        'tabular-nums-strict inline-block font-display',
        sizeClasses[size],
        toneClasses[tone],
        className
      )}
    >
      {formatted}
      {suffix && (
        <span className="ml-0.5 font-mono text-[0.42em] font-medium uppercase tracking-wider text-f1-muted">
          {suffix}
        </span>
      )}
    </span>
  );
}
