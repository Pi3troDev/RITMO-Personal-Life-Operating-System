import { TASK_PRIORITY_LABELS, type ChecklistItem, type Task, type TaskPriority } from '@ritmo/shared';
import {
  CalendarClock,
  CalendarDays,
  Clock,
  FolderKanban,
  Hourglass,
  ListChecks,
  Repeat,
  StickyNote,
  Target,
  Timer,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AreaLabel } from '@/components/shared/area-dot';
import { formatShortDate, formatTime, toDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dueLabel, dueState, type DueState } from './due';
import { PRIORITY_TONES, toneStyle } from './tones';
import { useTaskContext } from './use-task-context';

const CHIP = 'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium';
const TINTED = 'border-(--tone-line) bg-(--tone-soft) text-(--tone-ink)';
const NEUTRAL = 'border-transparent bg-muted text-muted-foreground';

export function PriorityTag({ priority, muted }: { priority: TaskPriority; muted?: boolean }) {
  if (priority === 'none') return null;
  const { token, icon: Icon } = PRIORITY_TONES[priority];
  return (
    <span
      style={toneStyle(token)}
      className={cn(
        CHIP,
        muted
          ? NEUTRAL
          : priority === 'urgent'
            ? 'border-transparent bg-destructive text-destructive-foreground'
            : TINTED,
      )}
    >
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">Prioridade </span>
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}

const DUE_STYLE: Record<DueState, { token?: string; icon: LucideIcon }> = {
  overdue: { token: 'coral', icon: TriangleAlert },
  today: { token: 'primary', icon: CalendarClock },
  upcoming: { icon: CalendarDays },
  done: { icon: CalendarDays },
};

export function DueChip({ task }: { task: Task }) {
  const state = dueState(task);
  if (!state || !task.dueDate) return null;
  const { token, icon: Icon } = DUE_STYLE[state];
  return (
    <span style={token ? toneStyle(token) : undefined} className={cn(CHIP, token ? TINTED : NEUTRAL)}>
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">Prazo: </span>
      {dueLabel(task.dueDate, state)}
    </span>
  );
}

export function ChecklistProgress({ checklist }: { checklist: ChecklistItem[] }) {
  if (checklist.length === 0) return null;
  const done = checklist.filter((c) => c.done).length;
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <ListChecks className="size-3 shrink-0" aria-hidden />
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
        <span
          className={cn('block h-full rounded-full', done === checklist.length ? 'bg-success' : 'bg-primary')}
          style={{ width: `${(done / checklist.length) * 100}%` }}
        />
      </span>
      <span className="tabular">
        <span className="sr-only">Checklist: </span>
        {done}/{checklist.length}
      </span>
    </div>
  );
}

function Fact({ icon: Icon, label, children }: { icon?: LucideIcon; label?: string; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-xs text-muted-foreground tabular">
      {Icon ? <Icon className="size-3 shrink-0" aria-hidden /> : null}
      {label ? <span className="sr-only">{label}: </span> : null}
      {/* Long names stay on one line; hovering shows the rest. */}
      <span className="min-w-0 truncate" title={typeof children === 'string' ? children : undefined}>
        {children}
      </span>
    </span>
  );
}

/** "09:30", with the date when the block is on a different day than the due date. */
function scheduleText(task: Task): string | null {
  if (!task.scheduledStart) return null;
  const start = new Date(task.scheduledStart);
  const sameDay = toDateKey(start) === task.dueDate;
  return sameDay ? formatTime(start) : `${formatShortDate(start)}, ${formatTime(start)}`;
}

/** The smaller facts of a task: estimate, time spent, time block, recurrence, notes and tags. */
export function TaskFacts({ task }: { task: Task }) {
  const scheduled = scheduleText(task);
  return (
    <>
      {task.estimateMinutes ? (
        <Fact icon={Hourglass} label="Estimativa">
          {formatDuration(task.estimateMinutes)}
        </Fact>
      ) : null}
      {task.spentMinutes > 0 ? (
        <Fact icon={Timer} label="Tempo gasto">
          {formatDuration(task.spentMinutes)}
        </Fact>
      ) : null}
      {scheduled ? (
        <Fact icon={Clock} label="Agendada">
          {scheduled}
        </Fact>
      ) : null}
      {task.recurrence ? <Fact icon={Repeat}>Repete</Fact> : null}
      {task.notes ? <Fact icon={StickyNote}>Notas</Fact> : null}
      {task.tags.map((tag) => (
        <Fact key={tag}>#{tag}</Fact>
      ))}
    </>
  );
}

export function ProjectFact({ name }: { name: string }) {
  return (
    <Fact icon={FolderKanban} label="Projeto">
      {name}
    </Fact>
  );
}

export function GoalFact({ name }: { name: string }) {
  return (
    <Fact icon={Target} label="Objetivo">
      {name}
    </Fact>
  );
}

/** Secondary line of a task: priority, due date, project, area, goal, checklist and the other facts. */
export function TaskMeta({ task, className, hideProject }: { task: Task; className?: string; hideProject?: boolean }) {
  const { area, project, goal } = useTaskContext(task);
  const checklistDone = task.checklist.filter((c) => c.done).length;

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5', className)}>
      <PriorityTag priority={task.priority} muted={task.status === 'done'} />
      <DueChip task={task} />
      {project && !hideProject ? <ProjectFact name={project.name} /> : null}
      <AreaLabel area={area} />
      {goal ? <GoalFact name={goal.name} /> : null}
      {task.checklist.length > 0 ? (
        <Fact icon={ListChecks} label="Checklist">
          {checklistDone}/{task.checklist.length}
        </Fact>
      ) : null}
      <TaskFacts task={task} />
    </div>
  );
}
