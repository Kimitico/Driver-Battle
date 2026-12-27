import { useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  accent?: 'red' | 'silver' | 'neutral';
}

const accentBorderClasses: Record<NonNullable<SelectProps['accent']>, string> = {
  red: 'border-l-2 border-l-f1-red',
  silver: 'border-l-2 border-l-f1-silver',
  neutral: '',
};

export function Select({
  label,
  options,
  placeholder,
  accent = 'neutral',
  id,
  className,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={selectId}
        className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-f1-muted"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          className={cn(
            'h-10 w-full cursor-pointer appearance-none rounded-sm border border-f1-border bg-f1-surface pl-3 pr-9 text-sm font-medium text-white transition-colors duration-150',
            'hover:border-f1-border-strong focus:border-f1-red focus:outline-none focus-visible:ring-1 focus-visible:ring-f1-red',
            'disabled:cursor-not-allowed disabled:opacity-50',
            accentBorderClasses[accent],
            className
          )}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-f1-muted"
        />
      </div>
    </div>
  );
}
