import { MOOD_LABELS, type Performance } from '@ritmo/shared';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { rangeLabel, shiftAnchor, visibleDays } from '@/features/agenda/range';
import { useSession } from '@/features/auth/api';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { usePerformance } from '../api';
import { AreaEffort } from './area-effort';
import { DoneBars } from './done-bars';
import { MonthCalendar } from './month-calendar';
import { MoodChart } from './mood-chart';
import { busiestDay, commonMood, comparison, describeDay, plural } from './summary';

export type Period = 'semana' | 'mes';

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="surface min-w-0 p-4">
      <p className="eyebrow">{label}</p>
      <p className="mt-1 text-2xl font-semibold leading-tight tabular">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function Panel({
  title,
  extra,
  children,
}: {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="surface flex flex-col p-4 sm:p-5">
      <header className="mb-4 flex flex-wrap items-center gap-2.5">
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
              label="Concluídas"
              value={String(total)}
              hint={comparison(data, period)}
            />
            <Stat
              label="Compromissos"
              value={String(events)}
            />
            <Stat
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
            />
            <Stat
              label="Humor registrado"
              value={plural(moods, 'dia', 'dias')}
              hint={`de ${data.days.length}`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel
              title={period === 'semana' ? 'Tarefas concluídas por dia' : 'Os dias mais cheios'}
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
              <p role="status" className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
                {picked ? (
                  describeDay(picked)
                ) : (
                  <span className="text-muted-foreground">
                    Clique em um dia para ver o detalhe.
                  </span>
                )}
              </p>
            </Panel>
            <Panel title="Esforço por área">
              <AreaEffort areas={data.areas} />
            </Panel>
          </div>
          <Panel
            title={`Humor ao longo ${period === 'semana' ? 'da semana' : 'do mês'}`}
            extra={
              frequent ? (
                <span className="ml-auto rounded-md border border-border px-2.5 py-1 text-xs font-medium">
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
