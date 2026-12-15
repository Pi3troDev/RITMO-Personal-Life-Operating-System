import {
  englishCardSchema,
  type EnglishCardInput,
  type ReviewGrade,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { ApiError, api } from '@/lib/http';

const cardsSchema = z.array(englishCardSchema);

/** Tudo do Centro de Inglês (cartões, resumo, prática) começa por `['english']`. */
const ENGLISH_KEY = ['english'] as const;

/** Todos os cartões, os mais novos primeiro. */
export function useCards() {
  return useQuery({
    queryKey: ['english', 'cards', 'all'],
    queryFn: () => api.get('/english/cards', { schema: cardsSchema }),
  });
}

/**
 * Os vencidos até `date`, os mais atrasados primeiro. A sessão de revisão guarda a lista que
 * recebeu, então esta consulta não se refaz sozinha enquanto a pessoa estuda.
 */
export function useDueCards(date: string) {
  return useQuery({
    queryKey: ['english', 'cards', 'due', date],
    queryFn: () => api.get('/english/cards', { query: { due: date }, schema: cardsSchema }),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useRefreshEnglish() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ENGLISH_KEY });
}

/** Sem `id` cria; com `id` substitui. */
export function useSaveCard() {
  const refresh = useRefreshEnglish();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: EnglishCardInput }) =>
      id
        ? api.put(`/english/cards/${id}`, input, { schema: englishCardSchema })
        : api.post('/english/cards', input, { schema: englishCardSchema }),
    onSettled: refresh,
  });
}

export function useDeleteCard() {
  const refresh = useRefreshEnglish();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/english/cards/${id}`),
    onSettled: refresh,
  });
}

export interface BulkResult {
  added: number;
  /** Termos que o servidor recusou (já existiam, limite, etc.), com o motivo. */
  failed: { term: string; message: string }[];
}

const BULK_PARALLEL = 4;

/** Cria os cartões de uma lista colada, poucos de cada vez; um que falha não derruba os outros. */
export function useAddCards() {
  const refresh = useRefreshEnglish();
  return useMutation({
    mutationFn: async (inputs: EnglishCardInput[]): Promise<BulkResult> => {
      const result: BulkResult = { added: 0, failed: [] };
      let next = 0;
      async function worker() {
        while (next < inputs.length) {
          const input = inputs[next++]!;
          try {
            await api.post('/english/cards', input, { schema: englishCardSchema });
            result.added += 1;
          } catch (error) {
            const message = error instanceof ApiError ? error.message : 'Não foi possível salvar.';
            result.failed.push({ term: input.term, message });
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(BULK_PARALLEL, inputs.length) }, worker));
      return result;
    },
    onSettled: refresh,
  });
}

/**
 * Avalia um cartão. As notas vão em fila, na ordem dada: "de novo" e a nota seguinte do mesmo
 * cartão não podem chegar ao servidor trocadas. Não recarrega nada: a sessão mexe na própria lista.
 */
export function useReviewCard() {
  return useMutation({
    scope: { id: 'english-review' },
    mutationFn: ({ id, grade, date }: { id: string; grade: ReviewGrade; date: string }) =>
      api.post(`/english/cards/${id}/review`, { date, grade }, { schema: englishCardSchema }),
  });
}

export interface PracticeBody {
  date: string;
  skill: 'listening' | 'reading';
  minutes: number;
  note: string;
}

/** Lança a sessão como prática do dia. A resposta não importa; quem lê é a aba de prática. */
export function useLogPractice() {
  const refresh = useRefreshEnglish();
  return useMutation({
    mutationFn: (body: PracticeBody) => api.post('/english/practice', body),
    onSettled: refresh,
  });
}
