import {
  englishClassSchema,
  englishEntrySchema,
  englishPracticeSchema,
  englishSettingsSchema,
  englishSummarySchema,
  type EnglishClass,
  type EnglishClassInput,
  type EnglishEntry,
  type EnglishEntryInput,
  type EnglishPractice,
  type EnglishPracticeInput,
  type EnglishSettings,
  type EnglishSettingsInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/http';
import { cardKindOf, type NewWord } from './logic';

/**
 * Tudo do Inglês mora sob a chave `['english', ...]`: o resumo depende de prática, aulas, diário e
 * cartões ao mesmo tempo, então qualquer mudança recarrega o módulo inteiro (os cartões também).
 */
function useInvalidateEnglish() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['english'] });
}

export function useEnglishSummary(date: string) {
  return useQuery({
    queryKey: ['english', 'summary', date],
    queryFn: () => api.get('/english/summary', { query: { date }, schema: englishSummarySchema }),
  });
}

export function useEnglishSettings() {
  return useQuery({
    queryKey: ['english', 'settings'],
    queryFn: () => api.get('/english/settings', { schema: englishSettingsSchema }),
  });
}

export function useSaveSettings() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: (input: EnglishSettingsInput): Promise<EnglishSettings> =>
      api.put('/english/settings', input, { schema: englishSettingsSchema }),
    onSettled: invalidate,
  });
}

// ---- Prática ----------------------------------------------------------------------------------

export function usePractice(from: string, to: string) {
  return useQuery({
    queryKey: ['english', 'practice', from, to],
    queryFn: () =>
      api.get('/english/practice', {
        query: { from, to },
        schema: z.array(englishPracticeSchema),
      }),
  });
}

export function useSavePractice() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id?: string;
      input: EnglishPracticeInput;
    }): Promise<EnglishPractice> =>
      id
        ? api.put(`/english/practice/${id}`, input, { schema: englishPracticeSchema })
        : api.post('/english/practice', input, { schema: englishPracticeSchema }),
    onSettled: invalidate,
  });
}

export function useDeletePractice() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/english/practice/${id}`),
    onSettled: invalidate,
  });
}

// ---- Diário de escrita ------------------------------------------------------------------------

export function useEntries() {
  return useQuery({
    queryKey: ['english', 'entries'],
    queryFn: () => api.get('/english/entries', { schema: z.array(englishEntrySchema) }),
  });
}

export function useSaveEntry() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: EnglishEntryInput }): Promise<EnglishEntry> =>
      id
        ? api.put(`/english/entries/${id}`, input, { schema: englishEntrySchema })
        : api.post('/english/entries', input, { schema: englishEntrySchema }),
    onSettled: invalidate,
  });
}

export function useDeleteEntry() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/english/entries/${id}`),
    onSettled: invalidate,
  });
}

// ---- Aulas registradas ------------------------------------------------------------------------

/** Sem período, o servidor devolve as 100 mais recentes: serve para o histórico e para os "já registrei". */
export function useEnglishClasses() {
  return useQuery({
    queryKey: ['english', 'classes'],
    queryFn: () => api.get('/english/classes', { schema: z.array(englishClassSchema) }),
  });
}

export function useSaveClass() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: EnglishClassInput }): Promise<EnglishClass> =>
      id
        ? api.put(`/english/classes/${id}`, input, { schema: englishClassSchema })
        : api.post('/english/classes', input, { schema: englishClassSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteClass() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/english/classes/${id}`),
    onSettled: invalidate,
  });
}

// ---- Cartões criados a partir das aulas -------------------------------------------------------

export interface CreateCardsResult {
  created: number;
  /** O termo já existia (a API responde 409). */
  duplicates: number;
  /** Quantos falharam por outro motivo e a primeira mensagem de erro. */
  failed: number;
  firstError?: string;
}

/**
 * Cria um cartão por palavra pela API de cartões. Um a um, para que uma palavra repetida (409) não
 * derrube as outras; o resultado conta o que aconteceu com cada uma.
 */
export function useCreateCards() {
  const invalidate = useInvalidateEnglish();
  return useMutation({
    mutationFn: async (words: NewWord[]): Promise<CreateCardsResult> => {
      const result: CreateCardsResult = { created: 0, duplicates: 0, failed: 0 };
      for (const word of words) {
        try {
          await api.post('/english/cards', {
            kind: cardKindOf(word.term),
            term: word.term,
            meaning: word.meaning,
          });
          result.created += 1;
        } catch (error) {
          if (error instanceof ApiError && error.status === 409) {
            result.duplicates += 1;
          } else {
            result.failed += 1;
            result.firstError ??= error instanceof Error ? error.message : undefined;
          }
        }
      }
      return result;
    },
    onSettled: invalidate,
  });
}
