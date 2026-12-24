import type { DayItem, DayOverview } from '@ritmo/shared';
import {
  CalendarCheck,
  CalendarClock,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { ProgressBar, ProgressRing } from '@/components/shared/progress';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { useSession } from '@/features/auth/api';
import { formatLongDate, formatTime, greeting, todayKey } from '@/lib/dates';
import { DEMO_MODE } from '@/lib/env';
import { formatDuration, formatPercent } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useDay, useToggleDayItem } from './api';
import { DreamOfDayCard } from './dream-card';
import { FocusCard } from './focus-card';
import { GoalsCard } from './goals-card';
import { HabitsCard } from './habits-card';
import { OverdueCard } from './overdue-card';
import { PerformanceView } from './performance/performance-view';
import { WeekPreview } from './performance/week-preview';
import { PostItWall } from './post-it-wall';
import { ProjectsCard } from './projects-card';
import { QuickAdd } from './quick-add';
import { quoteOfTheDay } from './quotes';
import { ReflectionCard } from './reflection-card';
import { Shortcuts } from './shortcuts';
import { StudiesCard } from './studies-card';
import { Timeline } from './timeline';
import { ViewSwitcher } from './view-switcher';

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="eyebrow truncate">{label}</p>
      <p className="mt-1 whitespace-nowrap text-xl font-semibold leading-tight tabular">{value}</p>
      {hint ? <p className="text-xs text-muted-foreground tabular">{hint}</p> : null}
    </div>
  );
}

function Hero({ overview, firstName }: { overview: DayOverview; firstName?: string }) {
  const s = overview.summary;
  const quote = quoteOfTheDay(new Date());
  const now = new Date();
  const next = overview.items.find((i) => i.kind === 'event' && i.start && i.status === 'pending' && new Date(i.start) > now);
  const overdue = overview.items.filter((i) => i.overdue).length;
  // O anel conta o que dá para concluir. No modo demonstração a taxa inclui todos os itens.
  const counted = overview.items.filter((i) => i.status !== 'skipped' && (DEMO_MODE || i.kind !== 'event'));
  // Com hábitos no dia o anel soma os dois, então "tarefas" deixaria de ser verdade.
  const unit = DEMO_MODE || counted.some((i) => i.kind === 'habit') ? 'itens' : 'tarefas';
  const done = counted.filter((i) => i.status === 'done').length;

  return (
    <section className="surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">{formatLongDate(new Date())}</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <figure className="mt-3 max-w-lg">
            <blockquote className="text-sm leading-relaxed text-muted-foreground">{quote}</blockquote>
            <figcaption className="sr-only">Frase de hoje</figcaption>
          </figure>
          {next ? (
            <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-md border border-border px-2.5 py-1 text-xs font-medium">
              <CalendarClock className="size-3.5 shrink-0 text-primary" aria-hidden />
              <span className="truncate">
                A seguir, {formatTime(new Date(next.start!))} · {next.title}
              </span>
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <ProgressRing
            value={s.completionRate}
            size={88}
            stroke={7}
            label={`${done} de ${counted.length} ${unit} do dia concluídas`}
          >
            <span className="text-lg">{formatPercent(s.completionRate)}</span>
          </ProgressRing>
          <p className="text-xs text-muted-foreground tabular">
            {done} de {counted.length} {unit}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
        <Metric label="Compromissos" value={String(s.eventsCount)} />
        <Metric
          label="Tarefas"
          value={`${s.tasksDone}/${s.tasksDone + s.tasksPending}`}
          hint="concluídas"
        />
        {/* Hábitos, tempo registrado e objetivos ainda só existem no modo demonstração. */}
        {DEMO_MODE ? (
          <>
            <Metric
              label="Hábitos"
              value={`${s.habitsDone}/${s.habitsScheduled}`}
              hint="hoje"
            />
            <Metric
              label="Tempo dedicado"
              value={formatDuration(s.spentMinutes)}
              hint={`${s.activeGoals} objetivos ativos`}
            />
          </>
        ) : (
          <>
            <Metric
              label="Planejado"
              value={formatDuration(s.plannedMinutes)}
              hint={`de ${formatDuration(s.capacityMinutes)}`}
            />
            <Metric label="Para trás" value={String(overdue)} hint="com prazo vencido" />
          </>
        )}
      </dl>
    </section>
  );
}

function CapacityCard({ overview }: { overview: DayOverview }) {
  const s = overview.summary;
  const ratio = s.capacityMinutes > 0 ? s.plannedMinutes / s.capacityMinutes : 0;
  const over = s.plannedMinutes > s.capacityMinutes;
  return (
    <section aria-labelledby="capacity-title" className="surface p-5">
      <h2 id="capacity-title" className="text-sm font-semibold">
        Carga do dia
      </h2>
      <p className="mt-3 text-2xl font-semibold tabular">
        {formatDuration(s.plannedMinutes)}
        <span className="text-sm font-normal text-muted-foreground"> de {formatDuration(s.capacityMinutes)}</span>
      </p>
      <ProgressBar
        value={Math.min(ratio, 1) * 100}
        className="mt-3 h-2"
        color={over ? 'var(--warning)' : undefined}
        label="Tempo planejado em relação à capacidade do dia"
      />
      <p className={cn('mt-3 text-xs leading-relaxed', over ? 'text-warning' : 'text-muted-foreground')}>
        {over
          ? `Você planejou ${formatDuration(s.plannedMinutes - s.capacityMinutes)} além da sua capacidade. Vale adiar algo para outro dia.`
          : 'Dentro da sua capacidade. Sobra espaço para imprevistos.'}
      </p>
    </section>
  );
}

function TodayView() {
  const date = todayKey();
  const { data: user } = useSession();
  const { data, isPending, isError, error, refetch } = useDay(date);
  const toggle = useToggleDayItem(date);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const quickAdd = useRef<HTMLInputElement>(null);
  // As atrasadas sem horário têm um cartão próprio; as que estão no foco continuam na linha do tempo.
  const overdue = data?.items.filter((i) => i.overdue && !i.start && !i.isFocus) ?? [];
  const timeline = data?.items.filter((i) => !overdue.includes(i) && i.kind !== 'habit') ?? [];

  function onToggle(item: DayItem) {
    setPendingId(item.id);
    toggle.mutate(item, {
      onError: (e) => toast.error(errorMessage(e)),
      onSettled: () => setPendingId(null),
    });
  }

  return (
    <div className="space-y-6">
      {isPending ? <RowsSkeleton rows={5} /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}

      {data ? (
        <>
          <div className="rise" style={{ '--i': 0 } as React.CSSProperties}>
            <Hero overview={data} firstName={user?.name.split(' ')[0]} />
          </div>
          <div className="rise empty:hidden" style={{ '--i': 1 } as React.CSSProperties}>
            <HabitsCard items={data.items} onToggle={onToggle} />
          </div>
          <div className="rise empty:hidden" style={{ '--i': 1 } as React.CSSProperties}>
            <GoalsCard />
          </div>
          <div className="rise empty:hidden" style={{ '--i': 1 } as React.CSSProperties}>
            <StudiesCard />
          </div>
          <div className="rise empty:hidden" style={{ '--i': 1 } as React.CSSProperties}>
            <DreamOfDayCard />
          </div>
          <div className="rise" style={{ '--i': 1 } as React.CSSProperties}>
            <WeekPreview />
          </div>
          <div className="rise" style={{ '--i': 1 } as React.CSSProperties}>
            <Shortcuts onNewTask={() => quickAdd.current?.focus()} />
          </div>
          <div className="rise" style={{ '--i': 2 } as React.CSSProperties}>
            <FocusCard date={date} items={data.items} focusTaskIds={data.focusTaskIds} onToggle={onToggle} />
          </div>

          <div className="rise grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]" style={{ '--i': 3 } as React.CSSProperties}>
            <section aria-labelledby="timeline-title" className="surface p-3 sm:p-4">
              <h2 id="timeline-title" className="px-2 pb-2 pt-1 text-sm font-semibold">
                Seu dia
              </h2>
              <QuickAdd date={date} inputRef={quickAdd} />
              {timeline.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title="Seu dia está livre"
                  description="Anote uma tarefa acima, ou aproveite o espaço. Um dia vazio também é válido."
                  className="border-0 py-8"
                />
              ) : (
                <Timeline items={timeline} onToggle={onToggle} pendingId={pendingId} />
              )}
            </section>
            <aside className="space-y-6">
              <OverdueCard date={date} items={overdue} />
              <CapacityCard overview={data} />
              <ReflectionCard key={date} date={date} reflection={data.reflection} />
            </aside>
          </div>

          <div className="rise" style={{ '--i': 4 } as React.CSSProperties}>
            <PostItWall />
          </div>
          <div className="rise" style={{ '--i': 5 } as React.CSSProperties}>
            <ProjectsCard />
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Meu Dia: o hoje, e o que aconteceu na semana e no mês. */
export function DayPage() {
  const [params] = useSearchParams();
  const requested = params.get('visao');
  const view = requested === 'semana' || requested === 'mes' ? requested : 'hoje';
  return (
    <div className="space-y-6">
      <ViewSwitcher current={view} />
      {view === 'hoje' ? <TodayView /> : <PerformanceView key={view} period={view} />}
    </div>
  );
}
