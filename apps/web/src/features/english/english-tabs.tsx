import { Link } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EnglishTab<T extends string> {
  value: T;
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
  to: string;
}

/**
 * As cinco abas do Inglês, como links de verdade (cada uma tem seu endereço). É o mesmo visual das
 * visões de Estudos e do Dev Space, com cinco colunas no computador e uma lista rolável no celular.
 */
export function EnglishTabs<T extends string>({
  tabs,
  current,
}: {
  tabs: EnglishTab<T>[];
  current: T;
}) {
  return (
    <nav
      aria-label="Seções do Inglês"
      className="grid grid-cols-5 gap-1.5 sm:gap-3"
    >
      {tabs.map(({ value, label, hint, icon: Icon, tone, to }) => {
        const active = value === current;
        return (
          <Link
            key={value}
            to={to}
            replace
            aria-current={active ? 'page' : undefined}
            style={{ '--tone': tone } as React.CSSProperties}
            className={cn(
              'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center transition-all hover:-translate-y-0.5 lg:flex-row lg:justify-start lg:gap-3 lg:p-3 lg:text-left',
              active
                ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_18%,var(--card))] shadow-[0_12px_28px_-18px_var(--tone)]'
                : 'border-border bg-card hover:border-[var(--tone)]',
            )}
          >
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-xl lg:size-10',
                active
                  ? 'bg-[var(--tone)] text-background'
                  : 'bg-[color-mix(in_oklab,var(--tone)_20%,transparent)] text-[var(--tone)]',
              )}
            >
              <Icon className="size-4 lg:size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold sm:text-sm lg:text-base">{label}</span>
              <span className="block truncate text-xs text-muted-foreground max-lg:sr-only">{hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
