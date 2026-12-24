import {
  bibleProgressSchema,
  devotionalSchema,
  fastSchema,
  journalEntrySchema,
  prayerLogSchema,
  prayerRequestSchema,
  savedVerseSchema,
  type BiblePlanInput,
  type DevotionalInput,
  type FastInput,
  type JournalEntryInput,
  type PrayerLogInput,
  type PrayerRequestInput,
  type SavedVerseInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { api, errorMessage } from '@/lib/http';

const PATH = '/spiritual';
const KEY = 'spiritual';

function useList<S extends z.ZodType>(name: string, path: string, schema: S) {
  return useQuery({
    queryKey: [KEY, name],
    queryFn: () => api.get(`${PATH}${path}`, { schema }),
    staleTime: 0,
  });
}

export const useBibleProgress = () => useList('bible', '/bible', bibleProgressSchema);
export const usePrayers = () =>
  useList('prayers', '/prayer-requests', z.array(prayerRequestSchema));
export const usePrayerLogs = () => useList('prayer-logs', '/prayer-logs', z.array(prayerLogSchema));
export const useFasts = () => useList('fasts', '/fasts', z.array(fastSchema));
export const useDevotionals = () =>
  useList('devotionals', '/devotionals', z.array(devotionalSchema));
export const useVerses = () => useList('verses', '/verses', z.array(savedVerseSchema));
export const useJournal = () => useList('journal', '/journal', z.array(journalEntrySchema));

/** Toda escrita avisa o erro na tela e recarrega o módulo. */
function useWrite<T>(mutationFn: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
}

export const useMarkChapter = () =>
  useWrite(({ book, chapter, read }: { book: string; chapter: number; read: boolean }) => {
    const path = `${PATH}/bible/${book}/chapters/${chapter}`;
    return read ? api.put(path) : api.delete(path);
  });
export const useMarkBook = () =>
  useWrite(({ book, read }: { book: string; read: boolean }) =>
    read ? api.put(`${PATH}/bible/${book}`) : api.delete(`${PATH}/bible/${book}`),
  );
/** `null` apaga a meta. */
export const useSavePlan = () =>
  useWrite((input: BiblePlanInput | null) =>
    input ? api.put(`${PATH}/bible/plan`, input) : api.delete(`${PATH}/bible/plan`),
  );

/** Cria (sem `id`) ou substitui. */
function save<T>(path: string, { id, input }: { id?: string; input: T }) {
  return id ? api.put(`${PATH}${path}/${id}`, input) : api.post(`${PATH}${path}`, input);
}
const useRemove = (path: string) => useWrite((key: string) => api.delete(`${PATH}${path}/${key}`));

export const useSavePrayer = () =>
  useWrite((v: { id?: string; input: PrayerRequestInput }) => save('/prayer-requests', v));
export const useDeletePrayer = () => useRemove('/prayer-requests');
export const useAddPrayerLog = () =>
  useWrite((input: PrayerLogInput) => api.post(`${PATH}/prayer-logs`, input));
export const useDeletePrayerLog = () => useRemove('/prayer-logs');

export const useSaveFast = () =>
  useWrite((v: { id?: string; input: FastInput }) => save('/fasts', v));
export const useEndFast = () => useWrite((id: string) => api.post(`${PATH}/fasts/${id}/end`));
export const useDeleteFast = () => useRemove('/fasts');

export const useSaveDevotional = () =>
  useWrite(({ date, input }: { date: string; input: DevotionalInput }) =>
    api.put(`${PATH}/devotionals/${date}`, input),
  );
/** O devocional é identificado pelo dia, não pelo id. */
export const useDeleteDevotional = () => useRemove('/devotionals');

export const useSaveVerse = () =>
  useWrite((v: { id?: string; input: SavedVerseInput }) => save('/verses', v));
export const useDeleteVerse = () => useRemove('/verses');

export const useSaveEntry = () =>
  useWrite((v: { id?: string; input: JournalEntryInput }) => save('/journal', v));
export const useDeleteEntry = () => useRemove('/journal');
