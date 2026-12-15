import {
  studySessionSchema,
  studySummarySchema,
  studyTopicSchema,
  studyTrackSchema,
  type StudySession,
  type StudySessionInput,
  type StudyTopic,
  type StudyTopicInput,
  type StudyTrack,
  type StudyTrackInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { todayKey } from '@/lib/dates';
import { api } from '@/lib/http';
import type { CatalogArea, CatalogTopic } from './catalog';
import { findTrack } from './summary';

const tracksSchema = z.array(studyTrackSchema);

export function useStudySummary(date: string) {
  return useQuery({
    queryKey: ['studies', 'summary', date],
    queryFn: () => api.get('/studies/summary', { query: { date }, schema: studySummarySchema }),
  });
}

export function useStudyTracks(date: string) {
  return useQuery({
    queryKey: ['studies', 'tracks', date],
    queryFn: () => api.get('/studies/tracks', { query: { date }, schema: tracksSchema }),
  });
}

export function useStudyTopics() {
  return useQuery({
    queryKey: ['studies', 'topics'],
    queryFn: () => api.get('/studies/topics', { schema: z.array(studyTopicSchema) }),
  });
}

export function useStudySessions(from: string, to: string) {
  return useQuery({
    queryKey: ['studies', 'sessions', from, to],
    queryFn: () =>
      api.get('/studies/sessions', { query: { from, to }, schema: z.array(studySessionSchema) }),
  });
}

/**
 * Tudo em Estudos deriva de sessões e tópicos (totais, sequência, resumo), então qualquer mudança
 * recarrega o módulo inteiro. Devolver a promessa mantém o botão ocupado até a tela estar em dia.
 */
function useInvalidateStudies() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['studies'] });
}

export function useSaveTrack() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: StudyTrackInput }): Promise<StudyTrack> =>
      id
        ? api.put(`/studies/tracks/${id}`, input, { schema: studyTrackSchema })
        : api.post('/studies/tracks', input, { schema: studyTrackSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteTrack() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/studies/tracks/${id}`),
    onSettled: invalidate,
  });
}

export type SaveTopic =
  | { id: string; input: StudyTopicInput; trackId?: never }
  | { id?: never; trackId: string; input: StudyTopicInput };

export function useSaveTopic() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: ({ id, trackId, input }: SaveTopic): Promise<StudyTopic> =>
      id
        ? api.put(`/studies/topics/${id}`, input, { schema: studyTopicSchema })
        : api.post(`/studies/tracks/${trackId}/topics`, input, { schema: studyTopicSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteTopic() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/studies/topics/${id}`),
    onSettled: invalidate,
  });
}

export function useSaveSession() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id?: string;
      input: StudySessionInput;
    }): Promise<StudySession> =>
      id
        ? api.put(`/studies/sessions/${id}`, input, { schema: studySessionSchema })
        : api.post('/studies/sessions', input, { schema: studySessionSchema }),
    onSettled: invalidate,
  });
}

export function useDeleteSession() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/studies/sessions/${id}`),
    onSettled: invalidate,
  });
}

/**
 * Um toque no catálogo: acha a trilha da área (pelo nome) ou cria, e põe o tópico nela.
 * A lista vem direto do servidor para nunca criar a mesma trilha duas vezes.
 */
export function useAddFromCatalog() {
  const invalidate = useInvalidateStudies();
  return useMutation({
    mutationFn: async ({ area, topic }: { area: CatalogArea; topic: CatalogTopic }) => {
      const tracks = await api.get('/studies/tracks', {
        query: { date: todayKey() },
        schema: tracksSchema,
      });
      const track =
        findTrack(tracks, area.name) ??
        (await api.post(
          '/studies/tracks',
          { name: area.name, color: area.color } satisfies StudyTrackInput,
          { schema: studyTrackSchema },
        ));
      return api.post(
        `/studies/tracks/${track.id}/topics`,
        { title: topic.title } satisfies StudyTopicInput,
        { schema: studyTopicSchema },
      );
    },
    onSettled: invalidate,
  });
}
