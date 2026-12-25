import {
  notificationListSchema,
  notificationPreferencesSchema,
  type MarkNotificationInput,
  type NotificationPreferences,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/http';

/** Com o app aberto, a lista é conferida de tempos em tempos. */
const REFRESH_MS = 5 * 60_000;

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => api.get('/notifications', { schema: notificationListSchema }),
    staleTime: 0,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: ['notifications', 'preferences'],
    queryFn: () => api.get('/notifications/preferences', { schema: notificationPreferencesSchema }),
    staleTime: 0,
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
}

export function useMarkNotification() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: MarkNotificationInput) => api.put('/notifications/state', input),
    onSettled: invalidate,
  });
}

export function useReadAllNotifications() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSettled: invalidate,
  });
}

export function useSavePreferences() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: NotificationPreferences) =>
      api.put('/notifications/preferences', input, { schema: notificationPreferencesSchema }),
    onSettled: invalidate,
  });
}
