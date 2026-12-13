import { useDroppable } from '@dnd-kit/core';
import type { BoardColumn, Task } from '@ritmo/shared';
import { ArrowDownToLine, Trash2, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { dueState } from './due';
import { KanbanCard } from './kanban-card';
import { COLUMN_TONES, toneStyle } from './tones';

export function KanbanColumn({
  column,
  tasks,
  columns,
  incoming,
  onMove,
  onDelete,
}: {
  column: BoardColumn;
  tasks: Task[];
  columns: BoardColumn[];
  /** The card being dragged, when it comes from another column. */
  incoming: boolean;
  onMove: (taskId: string, columnId: string) => void;
  onDelete: (tasks: Task[]) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const { token, icon: Icon, empty } = COLUMN_TONES[column.statusCategory];
  const overdue = tasks.filter((t) => dueState(t) === 'overdue').length;

  return (
    <section
      ref={setNodeRef}
      data-column={column.id}
      aria-label={column.name}
      style={toneStyle(token)}
      className={cn(
        'flex w-[82vw] max-w-80 shrink-0 snap-start flex-col gap-2 rounded-xl border border-t-4 border-(--tone-line) border-t-(--tone) bg-(--tone-wash) p-2 transition-shadow lg:w-auto lg:min-w-52 lg:max-w-none lg:flex-1',
        isOver && 'border-(--tone) shadow-[inset_0_0_0_2px_var(--tone)]',
      )}
    >
      <header className="flex items-center gap-2 px-1 py-1">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--tone-soft) text-(--tone-ink)">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold leading-tight text-(--tone-ink)">{column.name}</h3>
          {overdue > 0 ? (
            <p style={toneStyle('coral')} className="flex items-center gap-1 text-2xs font-medium text-(--tone-ink)">
              <TriangleAlert className="size-3" aria-hidden />
              {overdue === 1 ? '1 atrasada' : `${overdue} atrasadas`}
            </p>
          ) : null}
        </div>
        <span className="min-w-6 rounded-full bg-(--tone-soft) px-2 py-0.5 text-center text-xs font-semibold text-(--tone-ink) tabular">
          {tasks.length}
          <span className="sr-only"> {tasks.length === 1 ? 'tarefa' : 'tarefas'}</span>
        </span>
      </header>

      <div className="flex min-h-32 flex-1 flex-col gap-2">
        {isOver && incoming ? (
          <p className="flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-(--tone) bg-(--tone-soft) px-2 text-center text-xs font-medium text-(--tone-ink)">
            <ArrowDownToLine className="size-4 shrink-0" aria-hidden />
            Soltar em {column.name}
          </p>
        ) : null}
        {tasks.map((task) => (
          <KanbanCard
            key={task.id}
            task={task}
            columns={columns}
            onMove={onMove}
            onDelete={(one) => onDelete([one])}
          />
        ))}
        {column.statusCategory === 'done' && tasks.length > 0 ? (
          <button
            type="button"
            onClick={() => onDelete(tasks)}
            className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-dashed border-(--tone-line) text-xs text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive max-lg:min-h-11"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Limpar concluídas
          </button>
        ) : null}
        {tasks.length === 0 && !(isOver && incoming) ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-(--tone-line) px-3 py-7 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-(--tone-soft) text-(--tone-ink)">
              <Icon className="size-5" aria-hidden />
            </span>
            <p className="text-xs text-muted-foreground">{empty}</p>
            <p className="text-2xs text-subtle-foreground">Solte um cartão aqui</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
