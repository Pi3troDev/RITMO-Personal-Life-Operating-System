import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export interface ViewTab<T extends string> {
  value: T;
  label: string;
  hint: string;
  icon: LucideIcon;
  to: string;
}

/** As visões de uma tela, como abas sublinhadas. São links de verdade. */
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
    <nav aria-label={label} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border">
      {views.map(({ value, label: name, hint, icon: Icon, to }) => {
        const active = value === current;
        return (
          <Link
            key={value}
            to={to}
            replace
            title={hint}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors focus-visible:-outline-offset-2',
              active
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
            )}
          >
            <Icon className={cn('size-4', active && 'text-primary')} aria-hidden />
            {name}
            <span className="sr-only">{hint}</span>
          </Link>
        );
      })}
    </nav>
  );
}
