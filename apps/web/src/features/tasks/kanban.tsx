import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type { Board, Task } from '@ritmo/shared';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useUpdateTask } from './api';
import { DeleteTasksDialog } from './delete-tasks-dialog';
import { CardFace } from './kanban-card';
import { KanbanColumn } from './kanban-column';
import { COLUMN_TONES, toneStyle } from './tones';

export function Kanban({ board, tasks }: { board: Board; tasks: Task[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Task[] | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const update = useUpdateTask();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const columns = [...board.columns].sort((a, b) => a.position - b.position);
  const tasksIn = (columnId: string) =>
    tasks.filter((t) => t.columnId === columnId).sort((a, b) => a.position - b.position);

  function move(taskId: string, columnId: string) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.columnId === columnId) return;
    update.mutate(
      { id: taskId, columnId },
      { onError: (error) => toast.error(errorMessage(error)) },
    );
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    if (event.over) move(String(event.active.id), String(event.over.id));
  }

  /** On narrow screens: bring a column into view. */
  function show(columnId: string) {
    const container = scroller.current;
    const section = container?.querySelector(`[data-column="${CSS.escape(columnId)}"]`);
    if (!container || !section) return;
    const left = section.getBoundingClientRect().left - container.getBoundingClientRect().left;
    container.scrollBy({ left: left - 16, behavior: 'smooth' });
  }

  const active = tasks.find((t) => t.id === activeId);
  const title = (id: string | number) => tasks.find((t) => t.id === id)?.title ?? 'Cartão';
  const columnName = (id: string | number) => columns.find((c) => c.id === id)?.name ?? '';

  // dnd-kit reads these to screen readers; its defaults are in English and expose ids.
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Cartão “${title(active.id)}” selecionado.`,
    onDragOver: ({ active, over }) =>
      over
        ? `“${title(active.id)}” sobre a coluna ${columnName(over.id)}.`
        : `“${title(active.id)}” fora das colunas.`,
    onDragEnd: ({ active, over }) =>
      over ? `“${title(active.id)}” solto em ${columnName(over.id)}.` : `“${title(active.id)}” solto.`,
    onDragCancel: ({ active }) => `Movimento de “${title(active.id)}” cancelado.`,
  };

  return (
    <DndContext
      sensors={sensors}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Para pegar o cartão, pressione espaço ou Enter. Use as setas para mover, espaço para soltar e Esc para cancelar.',
        },
      }}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <nav aria-label="Colunas do quadro" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-thin lg:hidden">
        {columns.map((column) => {
          const { token, icon: Icon } = COLUMN_TONES[column.statusCategory];
          const count = tasksIn(column.id).length;
          return (
            <button
              key={column.id}
              type="button"
              style={toneStyle(token)}
              onClick={() => show(column.id)}
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-(--tone-line) bg-(--tone-wash) px-3 text-xs font-medium text-(--tone-ink)"
            >
              <Icon className="size-4" aria-hidden />
              {column.name}
              <span className="rounded-full bg-(--tone-soft) px-1.5 tabular">{count}</span>
            </button>
          );
        })}
      </nav>

      <div
        ref={scroller}
        className={cn(
          '-mx-4 flex items-stretch gap-3 overflow-x-auto px-4 pb-3 scrollbar-thin lg:mx-0 lg:snap-none lg:px-0',
          // Snapping would fight the automatic scroll while a card is being dragged.
          !activeId && 'snap-x snap-mandatory scroll-px-4',
        )}
      >
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            columns={columns}
            tasks={tasksIn(column.id)}
            incoming={!!active && active.columnId !== column.id}
            onMove={move}
            onDelete={setDeleting}
          />
        ))}
      </div>

      {deleting ? <DeleteTasksDialog tasks={deleting} onClose={() => setDeleting(null)} /> : null}

      {/* The app panel uses backdrop-filter, which would offset a fixed preview rendered inside it. */}
      {createPortal(
        <DragOverlay>
          {active ? <CardFace task={active} className="rotate-2 cursor-grabbing shadow-lg ring-2 ring-primary/50" /> : null}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}
