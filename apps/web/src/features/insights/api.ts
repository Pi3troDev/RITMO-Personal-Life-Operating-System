import { insightsSchema } from '@ritmo/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/http';

export function useInsights() {
  return useQuery({
    queryKey: ['insights'],
    queryFn: () => api.get('/insights', { schema: insightsSchema }),
    // Os padrões mudam com o que se registra nas outras telas.
    staleTime: 0,
  });
}
