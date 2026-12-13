import { GOAL_CATEGORY_LABELS, type Goal, type Habit } from '@ritmo/shared';
import {
  ArrowLeft,
  CalendarClock,
  Flag,
  ListChecks,
  Pencil,
  Plus,
  Repeat,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useHabitCheckins, useHabits } from '@/features/habits/api';
import { HabitTile } from '@/features/habits/habit-board';
import { indexCheckins, markOf } from '@/features/habits/summary';
import { useCreateTask, useTasks, useUpdateTask } from '@/features/tasks/api';
import { toDateKey } from '@/lib/dates';
import { parseCurrencyToCents } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import {
  useAddMilestone,
  useAdvanceGoal,
  useDeleteMilestone,
  useSaveGoal,
  useToggleMilestone,
} from './api';
import { GoalIcon } from './icons';
import { deadlineText, metricText } from './summary';

const fail = (e: unknown) => toast.error(errorMessage(e));

function Section({
  icon: Icon,
  title,
  aside,
  children,
}: {
  icon: LucideIcon;
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="surface p-4 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-[var(--tone)]" aria-hidden />
        {title}
        {aside ? <span className="font-normal text-muted-foreground tabular">{aside}</span> : null}
      </h2>
      {children}
    </section>
  );
}

/** Um campo e um botão: serve para marcos, tarefas e o valor atual. */
function QuickAdd({
  label,
  button,
  busy,
  onAdd,
}: {
  label: string;
  button: string;
  busy: boolean;
  onAdd: (text: string, clear: () => void) => void;
}) {
  const [text, setText] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (clean) onAdd(clean, () => setText(''));
  }
  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <Input
        aria-label={label}
        placeholder={label}
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit" variant="outline" disabled={busy || !text.trim()}>
        <Plus aria-hidden /> {button}
      </Button>
    </form>
  );
}

function Milestones({ goal }: { goal: Goal }) {
  const toggle = useToggleMilestone();
  const add = useAddMilestone();
  const remove = useDeleteMilestone();
  const done = goal.milestones.filter((m) => m.done).length;

  return (
    <Section
      icon={Flag}
      title="Marcos"
      aside={goal.milestones.length ? `${done} de ${goal.milestones.length}` : undefined}
    >
      {goal.milestones.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Qual é o primeiro passo, pequeno o bastante para fazer nesta semana?
        </p>
      ) : null}
      {/* A linha liga os marcos, como um caminho. */}
      <ol className="relative space-y-1 before:absolute before:inset-y-3 before:left-[11px] before:w-px before:bg-[color-mix(in_oklab,var(--tone)_40%,transparent)]">
        {goal.milestones.map((milestone) => (
          <li
            key={milestone.id}
            className="group relative flex items-center gap-3 rounded-lg py-1.5 pr-1 hover:bg-muted/50"
          >
            <Checkbox
              checked={milestone.done}
              aria-label={milestone.title}
              className="relative size-6 rounded-full bg-card [--check:var(--tone)]"
              onCheckedChange={(checked) =>
                toggle.mutate(
                  { goalId: goal.id, milestoneId: milestone.id, done: checked === true },
                  { onError: fail },
                )
              }
            />
            <span
              className={cn(
                'flex-1 text-sm',
                milestone.done && 'text-muted-foreground line-through',
              )}
            >
              {milestone.title}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Apagar o marco ${milestone.title}`}
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
              onClick={() =>
                remove.mutate({ goalId: goal.id, milestoneId: milestone.id }, { onError: fail })
              }
            >
              <X aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      <QuickAdd
        label="Novo marco"
        button="Marco"
        busy={add.isPending}
        onAdd={(title, clear) =>
          add.mutate({ goalId: goal.id, title }, { onSuccess: clear, onError: fail })
        }
      />
    </Section>
  );
}

function Amount({ goal }: { goal: Goal }) {
  const advance = useAdvanceGoal();
  const metric = goal.metric!;
  const set = (value: number, clear?: () => void) =>
    advance.mutate({ id: goal.id, value }, { onSuccess: clear, onError: fail });

  return (
    <Section icon={Flag} title="Onde você está">
      <p className="text-2xl font-semibold tabular">{metricText(goal)}</p>
      <QuickAdd
        label={metric.kind === 'money' ? 'Valor guardado até agora' : 'Quantidade até agora'}
        button="Atualizar"
        busy={advance.isPending}
        onAdd={(text, clear) => {
          const value =
            metric.kind === 'money' ? parseCurrencyToCents(text) : Number(text.replace(',', '.'));
          if (value === null || !(value >= 0)) {
            toast.error('Digite um número.');
            return;
          }
          set(value, clear);
        }}
      />
      {metric.kind !== 'money' ? (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => set(metric.current + 1)}>
          <Plus aria-hidden /> Somar 1
        </Button>
      ) : null}
    </Section>
  );
}

function Informed({ goal }: { goal: Goal }) {
  const advance = useAdvanceGoal();
  const [value, setValue] = useState(goal.progress);
  const commit = () => {
    if (value !== goal.progress) advance.mutate({ id: goal.id, value }, { onError: fail });
  };
  return (
    <Section icon={Flag} title="Quanto já andou" aside={`${value}%`}>
      <input
        type="range"
        aria-label="Progresso em porcentagem"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
        className="h-6 w-full accent-[var(--tone)]"
      />
    </Section>
  );
}

function LinkedHabits({ goal }: { goal: Goal }) {
  const today = toDateKey(new Date());
  const { data: habits = [] } = useHabits();
  const marks = indexCheckins(useHabitCheckins(today, today).data ?? []);
  const navigate = useNavigate();
  const save = useSaveGoal();
  const linked = habits.filter((h) => goal.habitIds.includes(h.id));
  const free = habits.filter((h) => !goal.habitIds.includes(h.id) && h.status === 'active');

  // A API substitui o objetivo inteiro, então o vínculo vai junto com o resto como está.
  const link = (habit: Habit) =>
    save.mutate(
      {
        id: goal.id,
        input: {
          name: goal.name,
          description: goal.description,
          category: goal.category,
          color: goal.color,
          icon: goal.icon,
          areaId: goal.areaId,
          targetDate: goal.targetDate,
          progressMode: goal.progressMode,
          metric: goal.metric,
          status: goal.status,
          habitIds: [...goal.habitIds, habit.id],
        },
      },
      { onError: fail },
    );

  return (
    <Section icon={Repeat} title="Hábitos que ajudam">
      {linked.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Algo que você repete e que aproxima deste objetivo.
        </p>
      ) : (
        <ul className="space-y-3">
          {linked.map((habit) => (
            <HabitTile
              key={habit.id}
              habit={habit}
              date={today}
              mark={markOf(marks, habit, today)}
              onOpen={() => void navigate(`/habitos?habito=${habit.id}`)}
            />
          ))}
        </ul>
      )}
      {free.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Ligar:</span>
          {free.map((habit) => (
            <button
              key={habit.id}
              type="button"
              aria-label={`Ligar o hábito ${habit.name}`}
              onClick={() => link(habit)}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium hover:border-[var(--tone)]"
            >
              <Plus className="size-3" aria-hidden />
              {habit.name}
            </button>
          ))}
        </div>
      ) : null}
      {habits.length === 0 ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void navigate('/habitos')}
        >
          Criar um hábito
        </Button>
      ) : null}
    </Section>
  );
}

function LinkedTasks({ goal }: { goal: Goal }) {
  const { data: tasks = [] } = useTasks('all');
  const create = useCreateTask();
  const update = useUpdateTask();
  const linked = tasks.filter((t) => t.goalId === goal.id);

  return (
    <Section
      icon={ListChecks}
      title="Tarefas"
      aside={
        linked.length
          ? `${linked.filter((t) => t.status === 'done').length} de ${linked.length}`
          : undefined
      }
    >
      {linked.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          As ações pontuais deste objetivo ficam aqui e no seu quadro.
        </p>
      ) : null}
      <ul className="space-y-1">
        {linked.map((task) => (
          <li key={task.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg py-1.5 text-sm hover:bg-muted/50">
              <Checkbox
                checked={task.status === 'done'}
                onCheckedChange={(checked) =>
                  update.mutate(
                    { id: task.id, status: checked === true ? 'done' : 'todo' },
                    { onError: fail },
                  )
                }
              />
              <span className={cn(task.status === 'done' && 'text-muted-foreground line-through')}>
                {task.title}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <QuickAdd
        label="Nova tarefa deste objetivo"
        button="Tarefa"
        busy={create.isPending}
        onAdd={(title, clear) =>
          create.mutate({ title, goalId: goal.id }, { onSuccess: clear, onError: fail })
        }
      />
    </Section>
  );
}

/** A página de um objetivo: o porquê, o avanço e tudo o que puxa para ele. */
export function GoalDetail({
  goal,
  onBack,
  onEdit,
}: {
  goal: Goal;
  onBack: () => void;
  onEdit: () => void;
}) {
  const save = useSaveGoal();
  const top = useRef<HTMLDivElement>(null);
  const deadline = deadlineText(goal);
  const achieved = goal.status === 'completed';

  // As chaves importam: o Chrome devolve uma Promise, que o React tomaria por função de limpeza.
  useEffect(() => {
    void top.current?.scrollIntoView?.({ block: 'start' });
  }, []);

  function setStatus(status: 'completed' | 'active') {
    save.mutate(
      {
        id: goal.id,
        input: {
          name: goal.name,
          description: goal.description,
          category: goal.category,
          color: goal.color,
          icon: goal.icon,
          areaId: goal.areaId,
          targetDate: goal.targetDate,
          progressMode: goal.progressMode,
          metric: goal.metric,
          status,
        },
      },
      {
        onSuccess: () =>
          toast.success(status === 'completed' ? 'Objetivo conquistado.' : 'Objetivo reaberto.'),
        onError: fail,
      },
    );
  }

  return (
    <div ref={top} className="space-y-4" style={paletteTone(goal.color)}>
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden /> Voltar
        </Button>
        <Button variant="outline" onClick={onEdit}>
          <Pencil aria-hidden /> Editar
        </Button>
      </div>

      <section className="tinted flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
        <ProgressRing
          value={goal.progress / 100}
          size={132}
          stroke={11}
          color="var(--tone)"
          label={`${goal.name}: ${goal.progress}%`}
        >
          <span className="text-3xl">{goal.progress}%</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground sm:justify-start">
            <GoalIcon name={goal.icon} className="size-4 text-[var(--tone)]" />
            {GOAL_CATEGORY_LABELS[goal.category]}
          </p>
          {goal.description ? (
            <blockquote className="mt-2 font-serif text-xl italic leading-snug">
              “{goal.description}”
            </blockquote>
          ) : null}
          {achieved ? (
            <p className="mt-3 inline-flex -rotate-3 items-center gap-2 rounded-lg border-2 border-[var(--tone)] px-3 py-1 text-sm font-bold text-[var(--tone)]">
              <Trophy className="size-4" aria-hidden /> Conquistado
            </p>
          ) : deadline ? (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-sm tabular sm:justify-start">
              <CalendarClock className="size-4 text-muted-foreground" aria-hidden />
              {deadline}
            </p>
          ) : null}
        </div>
        {achieved ? (
          <Button variant="ghost" onClick={() => setStatus('active')}>
            Reabrir
          </Button>
        ) : goal.progress === 100 ? (
          <Button onClick={() => setStatus('completed')}>
            <Trophy aria-hidden /> Marcar como conquistado
          </Button>
        ) : null}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          {goal.progressMode === 'metric' && goal.metric ? <Amount goal={goal} /> : null}
          {goal.progressMode === 'manual' ? <Informed key={goal.progress} goal={goal} /> : null}
          <Milestones goal={goal} />
          <LinkedTasks goal={goal} />
        </div>
        <div>
          <LinkedHabits goal={goal} />
        </div>
      </div>
    </div>
  );
}
