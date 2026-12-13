import type { Habit } from '@ritmo/shared';
import { addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarRange, ChartColumn, Target, TrendingUp, type LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { formatPercent } from '@/lib/format';
import { useHabitCheckins } from '../api';
import { EvolutionChart } from './evolution-chart';
import { HabitRings } from './habit-rings';
import { byMonth, byWeekday, dailyTotals, insightsStart, rateOf, strongestDay } from './insights-data';
import { WeekdayBars } from './weekday-bars';
import { YearHeatmap } from './year-heatmap';

function Panel({
  icon: Icon,
  title,
  fact,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  /** A leitura do gráfico em uma frase. */
  fact: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`tinted p-4 sm:p-5 ${className ?? ''}`}
      // Textura bem fraca atrás de gráfico, para não competir com as marcas.
      style={{ '--grain': '13%' } as React.CSSProperties}
    >
      <h2 id={id} className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-[var(--tone)]" aria-hidden />
        {title}
      </h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">{fact}</p>
      {children}
    </section>
  );
}

/** Os gráficos, de todos os hábitos ou de um só. A cor vem de `--tone` em um ancestral. */
export function Insights({ habits, onOpen }: { habits: Habit[]; onOpen?: (habit: Habit) => void }) {
  const today = toDateKey(new Date());
  const query = useHabitCheckins(insightsStart(today), today);

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <RowsSkeleton rows={3} />;

  const totals = dailyTotals(habits, query.data, today);
  const counted = totals.filter((t) => t.expected > 0).length;
  const months = byMonth(totals).filter((m) => m.expected > 0);
  const [before, now] = [months.at(-2), months.at(-1)];
  const week = byWeekday(totals, toDateKey(addDays(fromDateKey(today), -89)));
  const best = strongestDay(week);
  const month = (m: NonNullable<typeof now>) => `${m.name.split(' ')[0]}: ${formatPercent(rateOf(m)!)}`;

  return (
    <div className="space-y-4">
      {counted < 7 ? (
        <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
          Os gráficos ganham forma com alguns dias de registro. Por enquanto há {counted === 1 ? '1 dia' : `${counted} dias`}.
        </p>
      ) : null}
      {onOpen ? (
        <section aria-labelledby="rings-title" className="space-y-3">
          <h2 id="rings-title" className="flex items-center gap-2 text-sm font-semibold">
            <Target className="size-4 text-primary" aria-hidden />
            Cada hábito nos últimos 30 dias
          </h2>
          <HabitRings habits={habits} onOpen={onOpen} />
        </section>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          icon={TrendingUp}
          title="Mês a mês"
          fact={now ? `${[now, before].filter((m) => m !== undefined).map(month).join(' · ')}.` : 'Ainda sem meses para comparar.'}
        >
          <EvolutionChart totals={totals} />
        </Panel>
        <Panel
          icon={ChartColumn}
          title="Dias da semana"
          fact={
            best
              ? `Seu dia mais forte é ${format(new Date(2026, 0, 4 + best.day), 'EEEE', { locale: ptBR })}: ${formatPercent(rateOf(best)!)}.`
              : 'Ainda sem dias suficientes para comparar.'
          }
        >
          <WeekdayBars week={week} />
        </Panel>
      </div>
      <Panel
        icon={CalendarRange}
        title="Seu ano"
        fact={`${totals.filter((t) => t.done > 0).length} dias com algo feito nos últimos 12 meses.`}
      >
        <YearHeatmap totals={totals} />
      </Panel>
    </div>
  );
}
