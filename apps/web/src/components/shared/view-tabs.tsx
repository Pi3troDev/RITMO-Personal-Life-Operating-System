import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export interface ViewTab<T extends string> {
  value: T;
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
  to: string;
}

/** As visões de uma tela, grandes o bastante para não passarem despercebidas. São links de verdade. */
export function ViewTabs<T extends string>({
  label,
  views,
  current,
}: {
  label: string;
  views: ViewTab<T>[];
  current: T;
}) {
  return (
    <nav aria-label={label} className={cn(
        'grid gap-2 sm:gap-3',
        views.length === 2
          ? 'grid-cols-2'
          : views.length === 4
            ? 'grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-3',
      )}>
      {views.map(({ value, label: name, hint, icon: Icon, tone, to }) => {
        const active = value === current;
        return (
          <Link
            key={value}
            to={to}
            replace
            aria-current={active ? 'page' : undefined}
            style={{ '--tone': tone } as React.CSSProperties}
            className={cn(
              'flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-all hover:-translate-y-0.5 sm:flex-row sm:gap-3 sm:text-left',
              active
                ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_18%,var(--card))] shadow-[0_12px_28px_-18px_var(--tone)]'
                : 'border-border bg-card hover:border-[var(--tone)]',
            )}
          >
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-xl',
                active
                  ? 'bg-[var(--tone)] text-background'
                  : 'bg-[color-mix(in_oklab,var(--tone)_20%,transparent)] text-[var(--tone)]',
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold sm:text-base">{name}</span>
              <span className="block text-xs text-muted-foreground max-sm:sr-only">{hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
