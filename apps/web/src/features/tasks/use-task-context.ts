import type { Task } from '@ritmo/shared';
import { useAreaMap } from '@/features/areas/api';
import { useGoals } from '@/features/goals/api';
import { useProjects } from '@/features/projects/api';

/** Names behind the ids a task carries. */
export function useTaskContext(task: Task) {
  const areas = useAreaMap();
  const projects = useProjects();
  // Metas ainda não existem na API: só busca quando a tarefa aponta para uma (modo demonstração).
  const goals = useGoals({ enabled: Boolean(task.goalId) });
  return {
    area: task.areaId ? areas.get(task.areaId) : undefined,
    project: projects.data?.find((p) => p.id === task.projectId),
    goal: goals.data?.find((g) => g.id === task.goalId),
  };
}
