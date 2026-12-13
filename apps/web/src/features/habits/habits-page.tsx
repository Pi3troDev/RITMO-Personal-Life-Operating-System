import type { Habit, HabitInput } from '@ritmo/shared';
import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Moon, Plus, Repeat, SquareCheck, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import { paletteTone } from '@/components/shared/palette';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { formatMonth, toDateKey, todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useDeleteHabit, useHabitCheckins, useHabits, useSaveHabit } from './api';
import { Insights } from './charts/insights';
import { HabitDialog } from './habit-dialog';
import { HabitIcon } from './icons';
import type { Brush } from './day-cell';
import { HabitBoard } from './habit-board';
import { HabitDetail } from './habit-detail';
import { MonthTable } from './month-table';
import { indexCheckins } from './summary';
import { HABIT_TEMPLATES } from './templates';

const BRUSHES = [
  { value: 'done', label: 'Feito', icon: Check },
  { value: 'skipped', label: 'Folga', icon: Moon },
] as const;

const VIEWS: ViewTab<'marcar' | 'evolucao'>[] = [
  { value: 'marcar', label: 'Marcar', hint: 'Hoje e o mês', icon: SquareCheck, tone: 'var(--primary)', to: '/habitos' },
  { value: 'evolucao', label: 'Evolução', hint: 'Seus gráficos', icon: TrendingUp, tone: 'var(--violet)', to: '/habitos?visao=evolucao' },
];

/**
 * Os começos prontos. Aparece na primeira visita e em "Novo hábito"; fica aberta depois de cada
 * escolha, para dar para pegar mais de um, e só sai quando a pessoa volta.
 */
function TemplateGallery({
  habits,
  onStart,
  onBlank,
  onBack,
}: {
  habits: Habit[];
  onStart: () => void;
  onBlank: () => void;
  onBack: () => void;
}) {
  const save = useSaveHabit();
  const remove = useDeleteHabit();
  const fail = (e: unknown) => toast.error(errorMessage(e));
  const taken = new Set(habits.map((h) => h.name.toLowerCase()));

  function add(template: HabitInput) {
    onStart();
    save.mutate(
      { input: template },
      {
        onSuccess: (saved) =>
          toast.success(`${template.name} adicionado.`, {
            action: { label: 'Desfazer', onClick: () => remove.mutate(saved.id, { onError: fail }) },
          }),
        onError: fail,
      },
    );
  }

  return (
    <section aria-labelledby="starters-title" className="surface-hero p-6">
      {habits.length > 0 ? (
        <Button variant="outline" size="sm" className="mb-4" onClick={onBack}>
          <ArrowLeft aria-hidden /> Voltar
        </Button>
      ) : (
        <Repeat className="mb-3 size-7 text-primary" aria-hidden />
      )}
      <h2 id="starters-title" className="text-lg font-semibold">
        {habits.length > 0 ? 'Sugestões' : 'Comece com uma sugestão'}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Só entra nos seus hábitos o que você tocar. Dá para mudar tudo depois.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {HABIT_TEMPLATES.map(({ hint, ...template }) => {
          const added = taken.has(template.name.toLowerCase());
          return (
            <li key={template.name} style={paletteTone(template.color)}>
              <button
                type="button"
                disabled={added || save.isPending}
                onClick={() => add(template)}
                className="tinted flex w-full items-center gap-3 p-4 text-left transition-transform enabled:hover:-translate-y-1 disabled:opacity-60"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--tone)] text-background">
                  <HabitIcon name={template.icon} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{template.name}</span>
                  <span className="block text-xs text-muted-foreground">{added ? 'Já adicionado' : hint}</span>
                </span>
                {added ? (
                  <Check className="size-5 text-[var(--tone)]" strokeWidth={3} aria-hidden />
                ) : (
                  <Plus className="size-4 text-muted-foreground" aria-hidden />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={onBlank}>
          Criar do zero
        </Button>
        {habits.length > 0 ? <Button onClick={onBack}>Ver meus hábitos ({habits.length})</Button> : null}
      </div>
    </section>
  );
}

export function HabitsPage() {
  const today = todayKey();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [brush, setBrush] = useState<Brush>('done');
  // `undefined`: fechado. `null`: criando. Um hábito: editando.
  const [editing, setEditing] = useState<Habit | null | undefined>(undefined);
  // O que está aberto fica no endereço, então o "voltar" do navegador e do celular também funciona.
  const [params, setParams] = useSearchParams();
  const picking = params.has('adicionar');
  const back = () => setParams({});
  const open = (habit: Habit) => setParams({ habito: habit.id });
  const habits = useHabits();
  const todayMarks = useHabitCheckins(today, today);
  const monthMarks = useHabitCheckins(toDateKey(month), toDateKey(endOfMonth(month)));

  const list = (habits.data ?? []).filter((h) => h.status !== 'archived');
  const current = indexCheckins(todayMarks.data ?? []);
  const isCurrentMonth = format(month, 'yyyy-MM') === today.slice(0, 7);
  const selected = list.find((h) => h.id === params.get('habito'));
  const gallery = !selected && (picking || list.length === 0);
  const overview = !selected && !gallery;
  const view = params.get('visao') === 'evolucao' ? 'evolucao' : 'marcar';
  const failed = [habits, todayMarks, monthMarks].find((q) => q.isError);

  return (
    <>
      <PageHeader
        title={selected?.name ?? 'Hábitos'}
        description="Um dia de cada vez. Dia sem registro não é erro, é só um dia sem registro."
        actions={
          overview ? (
            <Button onClick={() => setParams({ adicionar: '1' })}>
              <Plus aria-hidden /> Novo hábito
            </Button>
          ) : null
        }
      />
      {habits.isPending ? <RowsSkeleton rows={3} /> : null}
      {failed ? <ErrorState error={failed.error} onRetry={() => void failed.refetch()} /> : null}

      {habits.data && gallery ? (
        <TemplateGallery
          habits={list}
          onStart={() => setParams({ adicionar: '1' }, { replace: picking })}
          onBlank={() => setEditing(null)}
          onBack={back}
        />
      ) : null}

      {selected ? (
        <HabitDetail key={selected.id} habit={selected} today={today} onBack={back} onEdit={() => setEditing(selected)} />
      ) : null}

      {habits.data && overview ? (
        <div className="mb-6">
          <ViewTabs label="Visões dos Hábitos" views={VIEWS} current={view} />
        </div>
      ) : null}

      {habits.data && overview && view === 'evolucao' ? (
        // Os gráficos gerais usam o jade do app; cada anel tem a cor do próprio hábito.
        <div style={{ '--tone': 'var(--primary)' } as React.CSSProperties}>
          <Insights habits={list} onOpen={open} />
        </div>
      ) : null}

      {habits.data && overview && view === 'marcar' ? (
        <div className="space-y-8">
          <HabitBoard habits={list} marks={current} date={today} onOpen={open} />

          <section aria-labelledby="month-title" className="surface p-3 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}>
                <ChevronLeft aria-hidden />
              </Button>
              <Button variant="outline" size="icon" aria-label="Próximo mês" disabled={isCurrentMonth} onClick={() => setMonth(addMonths(month, 1))}>
                <ChevronRight aria-hidden />
              </Button>
              <h2 id="month-title" className="text-base font-semibold first-letter:uppercase">
                {formatMonth(month)}
              </h2>
              <div role="radiogroup" aria-label="O que o clique marca" className="ml-auto flex items-center gap-1 rounded-full border p-1">
                <span aria-hidden className="pl-2 text-xs text-muted-foreground">
                  Clique marca
                </span>
                {BRUSHES.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={brush === value}
                    onClick={() => setBrush(value)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium',
                      brush === value ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted',
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <MonthTable
              habits={list}
              marks={indexCheckins(monthMarks.data ?? [])}
              month={month}
              today={today}
              brush={brush}
              onOpen={open}
            />
          </section>
        </div>
      ) : null}

      {editing !== undefined ? <HabitDialog habit={editing} onClose={() => setEditing(undefined)} onCreated={back} /> : null}
    </>
  );
}
