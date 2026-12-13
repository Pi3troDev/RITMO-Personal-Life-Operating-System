import {
  dayOverviewSchema,
  performanceSchema,
  postItSchema,
  postItsSchema,
  reflectionSchema,
  shortcutSchema,
  shortcutsSchema,
  taskSchema,
  type CreatePostItInput,
  type CreateShortcutInput,
  type DayItem,
  type SetFocusInput,
  type UpsertReflectionInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toDataUrl } from '@/features/projects/api';
import { api } from '@/lib/http';

export const dayKey = (date: string) => ['day', date] as const;

export function useDay(date: string) {
  return useQuery({
    queryKey: dayKey(date),
    queryFn: () => api.get('/day', { query: { date }, schema: dayOverviewSchema }),
  });
}

function useInvalidateDay() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['day'] });
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['habits'] });
  };
}

/** Completes or reopens an item of the day, whatever it is (task or habit). */
export function useToggleDayItem(date: string) {
  const invalidate = useInvalidateDay();
  return useMutation({
    mutationFn: async (item: DayItem) => {
      const done = item.status === 'done';
      if (item.kind === 'task') {
        await api.patch(`/tasks/${item.refId}`, { status: done ? 'todo' : 'done' });
      } else if (item.kind === 'habit') {
        if (done) await api.delete(`/habits/${item.refId}/checkins/${date}`);
        else await api.put(`/habits/${item.refId}/checkins/${date}`, { status: 'done' });
      }
    },
    onSettled: invalidate,
  });
}

export function useSetFocus(date: string) {
  const invalidate = useInvalidateDay();
  return useMutation({
    mutationFn: (input: SetFocusInput) =>
      api.put(`/day/${date}/focus`, input, { schema: dayOverviewSchema }),
    onSettled: invalidate,
  });
}

export function useSaveReflection(date: string) {
  const invalidate = useInvalidateDay();
  return useMutation({
    mutationFn: (input: UpsertReflectionInput) =>
      api.put(`/day/${date}/reflection`, input, { schema: reflectionSchema }),
    onSettled: invalidate,
  });
}

/** Creates a task already due on `date`, so it shows up on that day. */
export function useAddTaskForDay(date: string) {
  const invalidate = useInvalidateDay();
  return useMutation({
    mutationFn: (title: string) => api.post('/tasks', { title, dueDate: date }, { schema: taskSchema }),
    onSettled: invalidate,
  });
}

/** Moves the due date of overdue tasks to `date`. */
export function useBringToDay(date: string) {
  const invalidate = useInvalidateDay();
  return useMutation({
    mutationFn: async (taskIds: string[]) => {
      for (const id of taskIds) await api.patch(`/tasks/${id}`, { dueDate: date });
    },
    onSettled: invalidate,
  });
}

const shortcutsKey = ['shortcuts'] as const;

export function useShortcuts() {
  return useQuery({
    queryKey: shortcutsKey,
    queryFn: () => api.get('/shortcuts', { schema: shortcutsSchema }),
    staleTime: 5 * 60_000,
  });
}

export function useCreateShortcut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateShortcutInput) => api.post('/shortcuts', input, { schema: shortcutSchema }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: shortcutsKey }),
  });
}

export function useUpdateShortcut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: CreateShortcutInput & { id: string }) =>
      api.put(`/shortcuts/${id}`, input, { schema: shortcutSchema }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: shortcutsKey }),
  });
}

/** Sends a new logo, or removes the current one when `file` is `null`. */
export function useSaveShortcutLogo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File | null }) => {
      if (!file) return void (await api.delete(`/shortcuts/${id}/logo`));
      const form = new FormData();
      form.append('file', file);
      await api.put(`/shortcuts/${id}/logo`, form);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: shortcutsKey }),
  });
}

/** The logo as a data URL: the route requires login, so the image is fetched with the token. */
export function useShortcutLogo(id: string, version: string | null) {
  return useQuery({
    queryKey: ['shortcut-logo', id, version],
    queryFn: async () => toDataUrl(await api.blob(`/shortcuts/${id}/logo`)),
    enabled: version !== null,
    staleTime: Infinity,
  });
}

export function useDeleteShortcut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/shortcuts/${id}`),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: shortcutsKey }),
  });
}

const postItsKey = ['post-its'] as const;

export function usePostIts() {
  return useQuery({
    queryKey: postItsKey,
    queryFn: () => api.get('/post-its', { schema: postItsSchema }),
  });
}

function useInvalidatePostIts() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: postItsKey });
}

export function useCreatePostIt() {
  const invalidate = useInvalidatePostIts();
  return useMutation({
    mutationFn: (input: CreatePostItInput) => api.post('/post-its', input, { schema: postItSchema }),
    onSettled: invalidate,
  });
}

export function useUpdatePostIt() {
  const invalidate = useInvalidatePostIts();
  return useMutation({
    mutationFn: ({ id, ...input }: CreatePostItInput & { id: string }) =>
      api.put(`/post-its/${id}`, input, { schema: postItSchema }),
    onSettled: invalidate,
  });
}

export function useDeletePostIt() {
  const invalidate = useInvalidatePostIts();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/post-its/${id}`),
    onSettled: invalidate,
  });
}

/** Semana ou mês. Sempre busca de novo: a aba "Hoje" muda esses números. */
export function usePerformance(from: string, to: string) {
  return useQuery({
    queryKey: ['performance', from, to],
    queryFn: () => api.get('/performance', { query: { from, to }, schema: performanceSchema }),
    refetchOnMount: 'always',
  });
}
