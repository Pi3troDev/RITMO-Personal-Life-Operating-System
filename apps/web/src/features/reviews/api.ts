import {
  reviewOverviewSchema,
  reviewPageSchema,
  type ReviewType,
  type SaveReviewInput,
} from '@ritmo/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/http';

/** Sem `date`, o servidor responde o período de hoje, no fuso do perfil. */
export function useReview(type: ReviewType, date: string | undefined) {
  return useQuery({
    queryKey: ['reviews', 'period', type, date ?? 'current'],
    queryFn: () => api.get(`/reviews/${type}`, { query: { date }, schema: reviewOverviewSchema }),
    // Os números mudam quando a pessoa registra algo em outra tela.
    staleTime: 0,
  });
}

export function useReviewHistory(type: ReviewType) {
  return useInfiniteQuery({
    queryKey: ['reviews', 'history', type],
    queryFn: ({ pageParam }) =>
      api.get('/reviews', { query: { type, page: pageParam }, schema: reviewPageSchema }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
    staleTime: 0,
  });
}

export function useSaveReview(type: ReviewType) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ periodStart, input }: { periodStart: string; input: SaveReviewInput }) =>
      api.put(`/reviews/${type}/${periodStart}`, input, { schema: reviewOverviewSchema }),
    // Sem devolver a promessa: o aviso de "salvo" não espera a releitura, que remonta o formulário.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['reviews'] }),
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/${id}`),
    // Sem devolver a promessa: o aviso de "salvo" não espera a releitura, que remonta o formulário.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['reviews'] }),
  });
}
