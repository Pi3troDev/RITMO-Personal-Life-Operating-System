import { goalSchema, type Goal, type GoalInput } from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

const LIST = ['goals', 'list'];

export function useGoals({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: LIST,
    queryFn: () => api.get('/goals', { schema: z.array(goalSchema) }),
  });
}

/** Vínculos aparecem nos hábitos, no progresso dos sonhos e na contagem do Meu Dia. */
function useInvalidateGoals() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['goals'] });
    void queryClient.invalidateQueries({ queryKey: ['habits'] });
    void queryClient.invalidateQueries({ queryKey: ['day'] });
    void queryClient.invalidateQueries({ queryKey: ['dreams'] });
  };
}

export function useSaveGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: GoalInput }) =>
      id
        ? api.put(`/goals/${id}`, input, { schema: goalSchema })
        : api.post('/goals', input, { schema: goalSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/goals/${id}`),
    onSettled: invalidate,
  });
}

export function useAdvanceGoal() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ id, value }: { id: string; value: number }) =>
      api.put(`/goals/${id}/progress`, { value }, { schema: goalSchema }),
    onSettled: invalidate,
  });
}

export function useAddMilestone() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ goalId, title }: { goalId: string; title: string }) =>
      api.post(`/goals/${goalId}/milestones`, { title }, { schema: goalSchema }),
    onSettled: invalidate,
  });
}

export function useToggleMilestone() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({
      goalId,
      milestoneId,
      done,
    }: {
      goalId: string;
      milestoneId: string;
      done: boolean;
    }) => api.patch(`/goals/${goalId}/milestones/${milestoneId}`, { done }, { schema: goalSchema }),
    // Marcar precisa responder no toque; a resposta do servidor corrige o percentual.
    onMutate: async ({ goalId, milestoneId, done }) => {
      await queryClient.cancelQueries({ queryKey: LIST });
      const previous = queryClient.getQueryData<Goal[]>(LIST);
      queryClient.setQueryData<Goal[]>(LIST, (goals) =>
        goals?.map((goal) =>
          goal.id === goalId
            ? {
                ...goal,
                milestones: goal.milestones.map((m) => (m.id === milestoneId ? { ...m, done } : m)),
              }
            : goal,
        ),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(LIST, context?.previous),
    onSettled: invalidate,
  });
}

export function useDeleteMilestone() {
  const invalidate = useInvalidateGoals();
  return useMutation({
    mutationFn: ({ goalId, milestoneId }: { goalId: string; milestoneId: string }) =>
      api.delete(`/goals/${goalId}/milestones/${milestoneId}`),
    onSettled: invalidate,
  });
}
