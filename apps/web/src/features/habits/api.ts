import {
  habitCheckinSchema,
  habitSchema,
  type Habit,
  type HabitCheckin,
  type HabitInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

export function useHabits() {
  return useQuery({
    queryKey: ['habits', 'list'],
    queryFn: () => api.get('/habits', { schema: z.array(habitSchema) }),
  });
}

export function useHabitCheckins(from: string, to: string) {
  return useQuery({
    queryKey: ['habits', 'checkins', from, to],
    queryFn: () => api.get('/habits/checkins', { query: { from, to }, schema: z.array(habitCheckinSchema) }),
  });
}

function useInvalidateHabits() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['habits'] });
    void queryClient.invalidateQueries({ queryKey: ['day'] });
  };
}

export interface Mark {
  habit: Habit;
  date: string;
  /** `null` apaga o registro. */
  status: 'done' | 'skipped' | null;
  /** Quanto foi feito; vazio significa o valor inteiro. */
  value?: number;
}

/** O que o servidor vai gravar, para a tela responder antes dele. */
function predict({ habit, date, status, value }: Mark): HabitCheckin | null {
  if (!status) return null;
  if (status === 'skipped') return { habitId: habit.id, date, status, value: null };
  const amount = habit.targetValue ? (value ?? habit.targetValue) : null;
  const partial = amount !== null && habit.targetValue !== null && amount < habit.targetValue;
  return { habitId: habit.id, date, status: partial ? 'partial' : 'done', value: amount };
}

export function useSetCheckin() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateHabits();
  const key = ['habits', 'checkins'];
  return useMutation({
    mutationFn: ({ habit, date, status, value }: Mark) =>
      status
        ? api.put(`/habits/${habit.id}/checkins/${date}`, { status, value: value ?? null })
        : api.delete(`/habits/${habit.id}/checkins/${date}`),
    onMutate: async (mark) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueriesData<HabitCheckin[]>({ queryKey: key });
      const next = predict(mark);
      for (const [queryKey, data] of previous) {
        const [, , from, to] = queryKey as string[];
        if (!data || mark.date < from! || mark.date > to!) continue;
        const others = data.filter((c) => !(c.habitId === mark.habit.id && c.date === mark.date));
        queryClient.setQueryData(queryKey, next ? [...others, next] : others);
      }
      return { previous };
    },
    onError: (_error, _mark, context) => {
      context?.previous.forEach(([queryKey, data]) => queryClient.setQueryData(queryKey, data));
    },
    onSettled: invalidate,
  });
}

export function useSaveHabit() {
  const invalidate = useInvalidateHabits();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: HabitInput }) =>
      id
        ? api.put(`/habits/${id}`, input, { schema: habitSchema })
        : api.post('/habits', input, { schema: habitSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteHabit() {
  const invalidate = useInvalidateHabits();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/habits/${id}`),
    onSettled: invalidate,
  });
}
