import type { Task } from '@ritmo/shared';
import { formatRelativeDay, fromDateKey, todayKey } from '@/lib/dates';

export type DueState = 'overdue' | 'today' | 'upcoming' | 'done';

/** How the due date of a task reads today. Finished tasks are never overdue. */
export function dueState(
  task: Pick<Task, 'dueDate' | 'status'>,
  today: string = todayKey(),
): DueState | null {
  if (!task.dueDate) return null;
  if (task.status === 'done') return 'done';
  if (task.dueDate < today) return 'overdue';
  return task.dueDate === today ? 'today' : 'upcoming';
}

/** "Hoje", "Amanhã", "15 dez" or "Atrasada · ontem". */
export function dueLabel(dueDate: string, state: DueState): string {
  const day = formatRelativeDay(fromDateKey(dueDate));
  return state === 'overdue' ? `Atrasada · ${day.toLowerCase()}` : day;
}
