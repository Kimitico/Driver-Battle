import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  className?: string;
  /** When false, only the active tabpanel is mounted (useful for responsive charts). */
  mountInactive?: boolean;
}

export function Tabs({
  items,
  activeId,
  onChange,
  ariaLabel,
  className,
  mountInactive = true,
}: TabsProps) {
  const baseId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = items.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();

    const targetItem = items[nextIndex];
    if (!targetItem) return;

    onChange(targetItem.id);
    const targetButton = buttonRefs.current[nextIndex];
    targetButton?.focus();
    if (typeof targetButton?.scrollIntoView === 'function') {
      targetButton.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex gap-1 overflow-x-auto border-b border-f1-border"
      >
        {items.map((item, index) => {
          const isSelected = item.id === activeId;
          const tabId = `${baseId}-tab-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                'f1-tab relative flex-none whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-colors duration-150',
                isSelected ? 'text-white' : 'text-f1-muted hover:text-white'
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item) => {
        const isSelected = item.id === activeId;
        if (!mountInactive && !isSelected) return null;
        const tabId = `${baseId}-tab-${item.id}`;

        return (
          <div
            key={item.id}
            role="tabpanel"
            aria-labelledby={tabId}
            tabIndex={isSelected ? 0 : undefined}
            hidden={!isSelected}
          >
            <div className="pt-4">{item.content}</div>
          </div>
        );
      })}
    </div>
  );
}
