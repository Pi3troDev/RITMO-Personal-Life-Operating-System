import { dreamSchema, type Dream, type DreamInput } from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

/**
 * As fotos são privadas: ficam só na memória (cache do React Query, limpo ao sair) e nunca vão
 * para o armazenamento do navegador.
 */
export function useDreams() {
  return useQuery({
    queryKey: ['dreams', 'list'],
    queryFn: () => api.get('/dreams', { schema: z.array(dreamSchema) }),
    // O progresso vem também dos objetivos, que mudam em outra tela.
    staleTime: 0,
  });
}

/** O sonho do dia; `null` quando não há nenhum por realizar (204). */
export function useDreamOfDay(date: string) {
  return useQuery({
    queryKey: ['dreams', 'today', date],
    queryFn: async () =>
      (await api.get('/dreams/today', { query: { date }, schema: dreamSchema })) ?? null,
    staleTime: 0,
  });
}

/** Os bytes da foto. A rota exige login, então uma tag `<img src>` não serviria. */
export function useDreamImage(dream: Pick<Dream, 'id' | 'hasImage' | 'imageVersion'>) {
  return useQuery({
    queryKey: ['dream-image', dream.id, dream.imageVersion],
    // `no-store`: a foto também não fica no cache em disco do navegador.
    queryFn: () => api.blob(`/dreams/${dream.id}/image`, { cache: 'no-store' }),
    enabled: dream.hasImage,
    staleTime: Infinity,
  });
}

/** Os campos que o PUT substitui, a partir de um sonho já salvo. */
export function toDreamInput(dream: Dream): DreamInput {
  return {
    title: dream.title,
    why: dream.why,
    targetDate: dream.targetDate,
    goalId: dream.goalId,
    manualProgress: dream.manualProgress,
    achieved: dream.achievedAt !== null,
  };
}

function useInvalidateDreams() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: ['dreams'] });
}

export interface SaveDream {
  id?: string;
  input: DreamInput;
  /** Arquivo: troca a foto. `null`: remove. Omitido: mantém. */
  photo?: File | null;
}

export function useSaveDream() {
  const invalidate = useInvalidateDreams();
  return useMutation({
    mutationFn: async ({ id, input, photo }: SaveDream) => {
      const saved = id
        ? await api.put(`/dreams/${id}`, input, { schema: dreamSchema })
        : await api.post('/dreams', input, { schema: dreamSchema });
      // A foto vai em um segundo pedido. Se ele falhar, o sonho já existe: devolve o erro à parte,
      // para a tela avisar sem criar o mesmo sonho duas vezes.
      let photoError: unknown = null;
      try {
        if (photo) {
          const form = new FormData();
          form.append('file', photo);
          await api.put(`/dreams/${saved.id}/image`, form, { schema: dreamSchema });
        } else if (photo === null && saved.hasImage) {
          await api.delete(`/dreams/${saved.id}/image`);
        }
      } catch (error) {
        photoError = error;
      }
      return { dream: saved, photoError };
    },
    onSettled: invalidate,
  });
}

export function useDeleteDream() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateDreams();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/dreams/${id}`),
    onSuccess: (_data, id) => queryClient.removeQueries({ queryKey: ['dream-image', id] }),
    onSettled: invalidate,
  });
}
