import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-sm border border-dashed border-f1-border bg-f1-surface px-6 py-10 text-center',
        className
      )}
    >
      {icon && (
        <div className="mb-3 text-f1-red" aria-hidden="true">
          {icon}
        </div>
      )}
      <h3 className="f1-heading text-xl font-bold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-f1-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
