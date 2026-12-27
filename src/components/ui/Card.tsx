import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type CardAccent = 'none' | 'top-red' | 'left-red' | 'right-red' | 'left-silver' | 'right-silver';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  accent?: CardAccent;
  surface?: 'card' | 'surface' | 'elevated';
  padded?: boolean;
  children: ReactNode;
}

const accentClasses: Record<CardAccent, string> = {
  none: '',
  'top-red': 'border-t-2 border-t-f1-red',
  'left-red': 'border-l-2 border-l-f1-red bg-red-wash',
  'right-red': 'border-r-2 border-r-f1-red bg-red-wash-right',
  'left-silver': 'border-l-2 border-l-f1-silver',
  'right-silver': 'border-r-2 border-r-f1-silver',
};

const surfaceClasses: Record<NonNullable<CardProps['surface']>, string> = {
  card: 'bg-f1-card',
  surface: 'bg-f1-surface',
  elevated: 'bg-f1-elevated',
};

export function Card({
  accent = 'none',
  surface = 'card',
  padded = true,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'relative rounded-sm border border-f1-border transition-colors duration-150',
        surfaceClasses[surface],
        accentClasses[accent],
        padded && 'p-4 sm:p-5',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
