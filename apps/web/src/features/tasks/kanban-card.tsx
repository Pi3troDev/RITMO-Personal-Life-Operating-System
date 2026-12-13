import { useDraggable } from '@dnd-kit/core';
import type { BoardColumn, Task } from '@ritmo/shared';
import { Ellipsis, GripVertical, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { AreaLabel } from '@/components/shared/area-dot';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { dueState } from './due';
import { ChecklistProgress, DueChip, GoalFact, PriorityTag, ProjectFact, TaskFacts } from './task-meta';
import { COLUMN_TONES, PRIORITY_TONES, toneStyle } from './tones';
import { useTaskContext } from './use-task-context';

const HANDLE =
  '-ml-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground max-lg:-my-2.5 max-lg:-ml-2.5 max-lg:size-11';

/** The card itself. `handle` and `action` are the interactive corners; the drag preview has neither. */
export function CardFace({
  task,
  handle,
  action,
  className,
}: {
  task: Task;
  handle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { area, project, goal } = useTaskContext(task);
  const done = task.status === 'done';
  const priority = !done && task.priority !== 'none' ? PRIORITY_TONES[task.priority] : null;
  const due = dueState(task);
  const hasFacts = !!(
    task.estimateMinutes ||
    task.spentMinutes ||
    task.scheduledStart ||
    task.recurrence ||
    task.notes ||
    task.tags.length
  );

  return (
    <article
      className={cn(
        'relative flex flex-col gap-2 overflow-hidden rounded-lg border border-foreground/10 bg-card p-3 shadow-sm transition-shadow hover:shadow-md dark:bg-secondary',
        due === 'overdue' && 'border-coral/70 dark:border-coral/60',
        className,
      )}
    >
      {priority ? (
        <span aria-hidden style={toneStyle(priority.token)} className="absolute inset-y-0 left-0 w-1 bg-(--tone)" />
      ) : null}

      <div className="flex min-h-6 items-center gap-1.5">
        {handle ?? (
          <span className={HANDLE} aria-hidden>
            <GripVertical className="size-4" />
          </span>
        )}
        <AreaLabel area={area} className="min-w-0 flex-1 truncate" />
        <span className="ml-auto flex">{action}</span>
      </div>

      <h4 className={cn('break-words text-sm font-semibold leading-snug', done && 'font-medium text-muted-foreground line-through')}>
        {task.title}
      </h4>

      {task.priority !== 'none' || task.dueDate ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityTag priority={task.priority} muted={done} />
          <DueChip task={task} />
        </div>
      ) : null}

      {task.description ? (
        <p className="line-clamp-2 break-words text-xs text-muted-foreground">{task.description}</p>
      ) : null}

      {project ? <ProjectFact name={project.name} /> : null}
      {goal ? <GoalFact name={goal.name} /> : null}
      <ChecklistProgress checklist={task.checklist} />

      {hasFacts ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-foreground/10 pt-2">
          <TaskFacts task={task} />
        </div>
      ) : null}
    </article>
  );
}

export function KanbanCard({
  task,
  columns,
  onMove,
  onDelete,
}: {
  task: Task;
  columns: BoardColumn[];
  onMove: (taskId: string, columnId: string) => void;
  onDelete: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: task.id,
  });
  return (
    <div ref={setNodeRef} className={cn('relative', isDragging && 'opacity-40')}>
      <CardFace
        task={task}
        className={cn(isDragging && 'border-dashed shadow-none')}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            className={cn(HANDLE, 'cursor-grab touch-none hover:bg-muted hover:text-foreground active:cursor-grabbing')}
            aria-label={`Arrastar: ${task.title}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        }
        action={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground max-lg:-my-2.5 max-lg:-mr-2.5 max-lg:size-11"
                aria-label={`Ações: ${task.title}`}
              >
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-52">
              {columns
                .filter((c) => c.id !== task.columnId)
                .map((c) => {
                  const { token, icon: Icon } = COLUMN_TONES[c.statusCategory];
                  return (
                    <DropdownMenuItem
                      key={c.id}
                      style={toneStyle(token)}
                      className="gap-2 max-lg:min-h-11"
                      onSelect={() => onMove(task.id, c.id)}
                    >
                      <Icon className="text-(--tone)" aria-hidden />
                      Mover para {c.name}
                    </DropdownMenuItem>
                  );
                })}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" className="gap-2 max-lg:min-h-11" onSelect={() => onDelete(task)}>
                <Trash2 aria-hidden />
                Excluir tarefa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
    </div>
  );
}
