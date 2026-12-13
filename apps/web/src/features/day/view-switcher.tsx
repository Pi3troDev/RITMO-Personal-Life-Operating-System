import { CalendarDays, CalendarRange, Sun, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export type DayView = 'hoje' | 'semana' | 'mes';

const VIEWS: { value: DayView; label: string; hint: string; icon: LucideIcon; tone: string; to: string }[] = [
  { value: 'hoje', label: 'Hoje', hint: 'O que fazer agora', icon: Sun, tone: 'var(--amber)', to: '/meu-dia' },
  { value: 'semana', label: 'Semana', hint: 'Seu ritmo dia a dia', icon: CalendarRange, tone: 'var(--primary)', to: '/meu-dia?visao=semana' },
  { value: 'mes', label: 'Mês', hint: 'Calendário e humor', icon: CalendarDays, tone: 'var(--violet)', to: '/meu-dia?visao=mes' },
];

/** As três visões do Meu Dia, grandes o bastante para não passarem despercebidas. São links de verdade. */
export function ViewSwitcher({ current }: { current: DayView }) {
  return (
    <nav aria-label="Visões do Meu Dia" className="grid grid-cols-3 gap-2 sm:gap-3">
      {VIEWS.map(({ value, label, hint, icon: Icon, tone, to }) => {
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
              <span className="block text-sm font-semibold sm:text-base">{label}</span>
              <span className="block text-xs text-muted-foreground max-sm:sr-only">{hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
