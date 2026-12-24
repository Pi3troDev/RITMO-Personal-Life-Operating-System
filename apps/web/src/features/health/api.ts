import {
  healthGoalsSchema,
  healthHistorySchema,
  healthTodaySchema,
  mealSchema,
  planDaySchema,
  sleepSchema,
  waterDaySchema,
  workoutSchema,
  type HealthGoalsInput,
  type MealInput,
  type PlanDayInput,
  type SleepInput,
  type WaterInput,
  type WorkoutInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

export function useToday() {
  return useQuery({
    queryKey: ['health', 'today'],
    queryFn: () => api.get('/health/today', { schema: healthTodaySchema }),
    staleTime: 0,
  });
}

export function useHistory(days: number) {
  return useQuery({
    queryKey: ['health', 'history', days],
    queryFn: () => api.get('/health/history', { query: { days }, schema: healthHistorySchema }),
    staleTime: 0,
  });
}

export function usePlan() {
  return useQuery({
    queryKey: ['health', 'plan'],
    queryFn: () => api.get('/health/plan', { schema: z.array(planDaySchema) }),
    staleTime: 0,
  });
}

/** Toda gravação muda pelo menos uma das três visões: invalida o módulo inteiro. */
function useHealthMutation<V>(mutationFn: (variables: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['health'] }),
  });
}

export const useSaveWorkout = () =>
  useHealthMutation(({ id, input }: { id?: string; input: WorkoutInput }) =>
    id
      ? api.put(`/health/workouts/${id}`, input, { schema: workoutSchema })
      : api.post('/health/workouts', input, { schema: workoutSchema }),
  );

export const useDeleteWorkout = () =>
  useHealthMutation((id: string) => api.delete(`/health/workouts/${id}`));

export const useAddWater = () =>
  useHealthMutation((input: WaterInput) =>
    api.post('/health/water', input, { schema: waterDaySchema }),
  );

export const useSaveSleep = () =>
  useHealthMutation(({ date, input }: { date: string; input: SleepInput }) =>
    api.put(`/health/sleep/${date}`, input, { schema: sleepSchema }),
  );

export const useDeleteSleep = () =>
  useHealthMutation((date: string) => api.delete(`/health/sleep/${date}`));

export const useSaveMeal = () =>
  useHealthMutation(({ id, input }: { id?: string; input: MealInput }) =>
    id
      ? api.put(`/health/meals/${id}`, input, { schema: mealSchema })
      : api.post('/health/meals', input, { schema: mealSchema }),
  );

export const useDeleteMeal = () =>
  useHealthMutation((id: string) => api.delete(`/health/meals/${id}`));

export const useSavePlanDay = () =>
  useHealthMutation(({ weekday, input }: { weekday: number; input: PlanDayInput }) =>
    api.put(`/health/plan/${weekday}`, input, { schema: planDaySchema }),
  );

export const useDeletePlanDay = () =>
  useHealthMutation((weekday: number) => api.delete(`/health/plan/${weekday}`));

export const useSaveGoals = () =>
  useHealthMutation((input: HealthGoalsInput) =>
    api.put('/health/goals', input, { schema: healthGoalsSchema }),
  );
