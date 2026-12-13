import { MOOD_LABELS, type Performance } from '@ritmo/shared';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CalendarClock,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Flame,
  Layers,
  SmilePlus,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { rangeLabel, shiftAnchor, visibleDays } from '@/features/agenda/range';
import { useSession } from '@/features/auth/api';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { usePerformance } from '../api';
import { AreaEffort } from './area-effort';
import { DoneBars } from './done-bars';
import { MonthCalendar } from './month-calendar';
import { MoodChart } from './mood-chart';
import { busiestDay, commonMood, comparison, describeDay, plural } from './summary';

export type Period = 'semana' | 'mes';

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  tone: string;
}) {
  return (
    <div
      className="tinted flex min-w-0 flex-col gap-3 p-4 transition-transform duration-300 hover:-translate-y-1"
      style={{ '--tone': tone } as React.CSSProperties}
    >
      <Icon
        className="pointer-events-none absolute -bottom-4 -right-4 -z-10 size-24 text-[var(--tone)] opacity-15"
        aria-hidden
      />
      <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--tone)] text-background shadow-[0_10px_20px_-8px_var(--tone)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="eyebrow">{label}</p>
        <p className="text-3xl font-bold leading-tight tabular">{value}</p>
        {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}

function Panel({
  title,
  icon: Icon,
  tone,
  extra,
  className,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tone: string;
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn('tinted flex flex-col p-4 sm:p-5', className)}
      // Atrás de gráficos a textura fica quase imperceptível, para não disputar com os dados.
      style={{ '--tone': tone, '--grain': '13%' } as React.CSSProperties}
    >
      <header className="mb-4 flex flex-wrap items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] text-[var(--tone)]">
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="text-sm font-semibold">{title}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}

/** A mesma informação dos gráficos, para quem prefere ler em linhas. */
function DayTable({ data }: { data: Performance }) {
  return (
    <details className="surface p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Ver dia a dia em tabela</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left tabular">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-medium">Dia</th>
              <th className="py-1 pr-3 font-medium">Concluídas</th>
              <th className="py-1 pr-3 font-medium">Compromissos</th>
              <th className="py-1 font-medium">Humor</th>
            </tr>
          </thead>
          <tbody>
            {data.days.map((day) => (
              <tr key={day.date} className="border-t border-border/50">
                <td className="py-1 pr-3">
                  {format(fromDateKey(day.date), 'EEE, dd/MM', { locale: ptBR })}
                </td>
                <td className="py-1 pr-3">{day.tasksDone}</td>
                <td className="py-1 pr-3">{day.events}</td>
                <td className="py-1">{day.mood ? MOOD_LABELS[day.mood] : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function PerformanceView({ period }: { period: Period }) {
  const { data: user } = useSession();
  const weekStartsOn = user?.weekStartsOn ?? 1;
  const [anchor, setAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(null);
  const days = visibleDays(period, anchor, weekStartsOn);
  // O calendário da agenda completa as semanas; aqui o mês é só o mês.
  const from = toDateKey(period === 'mes' ? startOfMonth(anchor) : days[0]!);
  const to = toDateKey(period === 'mes' ? endOfMonth(anchor) : days[days.length - 1]!);
  const { data, isPending, isError, error, refetch } = usePerformance(from, to);
  const running = to >= toDateKey(new Date());

  const total = data?.days.reduce((sum, d) => sum + d.tasksDone, 0) ?? 0;
  const events = data?.days.reduce((sum, d) => sum + d.events, 0) ?? 0;
  const moods = data?.days.filter((d) => d.mood).length ?? 0;
  const busiest = data ? busiestDay(data.days) : null;
  const frequent = data ? commonMood(data.days) : null;
  // Ao trocar de período o dia escolhido deixa de existir na lista, e a dica volta.
  const picked = data?.days.find((d) => d.date === selected);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Período anterior"
          onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Próximo período"
          disabled={running}
          onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
        <h2 className="text-lg font-semibold">{rangeLabel(period, anchor, days)}</h2>
        {running ? null : (
          <Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())}>
            {period === 'semana' ? 'Esta semana' : 'Este mês'}
          </Button>
        )}
      </div>

      {isPending ? <RowsSkeleton rows={5} /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              icon={CircleCheck}
              label="Concluídas"
              value={String(total)}
              hint={comparison(data, period)}
              tone="var(--primary)"
            />
            <Stat
              icon={CalendarClock}
              label="Compromissos"
              value={String(events)}
              tone="var(--sky)"
            />
            <Stat
              icon={Flame}
              label="Dia mais cheio"
              value={
                busiest
                  ? format(fromDateKey(busiest.date), period === 'semana' ? 'EEE' : 'd MMM', {
                      locale: ptBR,
                    })
                  : '—'
              }
              hint={
                busiest
                  ? plural(busiest.tasksDone, 'tarefa concluída', 'tarefas concluídas')
                  : 'Nada concluído ainda'
              }
              tone="var(--amber)"
            />
            <Stat
              icon={SmilePlus}
              label="Humor registrado"
              value={plural(moods, 'dia', 'dias')}
              hint={`de ${data.days.length}`}
              tone="var(--violet)"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel
              title={period === 'semana' ? 'Tarefas concluídas por dia' : 'Os dias mais cheios'}
              icon={period === 'semana' ? ChartColumn : CalendarDays}
              tone="var(--primary)"
            >
              {period === 'semana' ? (
                <DoneBars days={data.days} selected={selected} onSelect={setSelected} />
              ) : (
                <MonthCalendar
                  days={data.days}
                  weekStartsOn={weekStartsOn}
                  selected={selected}
                  onSelect={setSelected}
                />
              )}
              <p role="status" className="mt-3 rounded-xl bg-muted/50 px-3 py-2 text-sm">
                {picked ? (
                  describeDay(picked)
                ) : (
                  <span className="text-muted-foreground">
                    Clique em um dia para ver o detalhe.
                  </span>
                )}
              </p>
            </Panel>
            <Panel title="Esforço por área" icon={Layers} tone="var(--violet)">
              <AreaEffort areas={data.areas} />
            </Panel>
          </div>
          <Panel
            title={`Humor ao longo ${period === 'semana' ? 'da semana' : 'do mês'}`}
            icon={SmilePlus}
            tone="var(--sky)"
            extra={
              frequent ? (
                <span className="ml-auto rounded-full bg-foreground/10 px-2.5 py-1 text-xs font-medium">
                  Mais frequente: {MOOD_LABELS[frequent]}
                </span>
              ) : null
            }
          >
            <MoodChart days={data.days} />
          </Panel>
          <DayTable data={data} />
        </>
      ) : null}
    </div>
  );
}
