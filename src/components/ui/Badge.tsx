import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant =
  | 'accent'
  | 'neutral'
  | 'silver'
  | 'source-backed'
  | 'partial'
  | 'demo'
  | 'outline-red';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  accent: 'border-f1-red bg-f1-red text-white',
  neutral: 'border-f1-border bg-f1-surface text-f1-muted',
  silver: 'border-f1-silver bg-f1-silver text-f1-bg',
  'source-backed': 'border-f1-silver/40 bg-f1-surface text-white',
  partial: 'border-f1-border-strong bg-f1-elevated text-f1-silver border-dashed',
  demo: 'border-f1-red bg-f1-red/15 text-white border-dashed',
  'outline-red': 'border-f1-red bg-transparent text-white',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider',
        variantClasses[variant],
        className
      )}
      {...rest}
    >
      {variant === 'source-backed' && (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-none bg-f1-red" />
      )}
      {variant === 'demo' && (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-none border border-f1-red" />
      )}
      {children}
    </span>
  );
}
