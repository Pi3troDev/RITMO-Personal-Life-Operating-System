import {
  devBugSchema,
  devIdeaSchema,
  devJobSchema,
  devSkillSchema,
  SKILL_AREA_LABELS,
  studyTopicSchema,
  studyTrackSchema,
  type DevBugInput,
  type DevIdeaInput,
  type DevJobInput,
  type DevSkill,
  type DevSkillInput,
  type SkillArea,
  type StudyTopicInput,
  type StudyTrackInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { findTrack, hasTopic } from '@/features/studies/summary';
import { todayKey } from '@/lib/dates';
import { api } from '@/lib/http';
import { AREA_COLORS } from './catalog';

type Resource = 'skills' | 'bugs' | 'ideas' | 'jobs';

const listKey = (resource: Resource) => ['dev', resource];

function useList<S extends z.ZodType>(resource: Resource, schema: S) {
  return useQuery({
    queryKey: listKey(resource),
    queryFn: () => api.get(`/dev/${resource}`, { schema: z.array(schema) }),
  });
}

/** Sem `id` cria; com `id` substitui. */
function useSave<I, S extends z.ZodType>(resource: Resource, schema: S) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: I }) =>
      id
        ? api.put(`/dev/${resource}/${id}`, input, { schema })
        : api.post(`/dev/${resource}`, input, { schema }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey(resource) }),
  });
}

function useRemove(resource: Resource) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/dev/${resource}/${id}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey(resource) }),
  });
}

export const useBugs = () => useList('bugs', devBugSchema);
export const useSaveBug = () => useSave<DevBugInput, typeof devBugSchema>('bugs', devBugSchema);
export const useDeleteBug = () => useRemove('bugs');

export const useIdeas = () => useList('ideas', devIdeaSchema);
export const useSaveIdea = () => useSave<DevIdeaInput, typeof devIdeaSchema>('ideas', devIdeaSchema);
export const useDeleteIdea = () => useRemove('ideas');

export const useJobs = () => useList('jobs', devJobSchema);
export const useSaveJob = () => useSave<DevJobInput, typeof devJobSchema>('jobs', devJobSchema);
export const useDeleteJob = () => useRemove('jobs');

export const useSkills = () => useList('skills', devSkillSchema);
export const useSaveSkill = () =>
  useSave<DevSkillInput, typeof devSkillSchema>('skills', devSkillSchema);
export const useDeleteSkill = () => useRemove('skills');

/** Id provisório enquanto o servidor não responde: não dá para editar esse registro ainda. */
export const isPendingId = (id: string) => id.startsWith('pending-');

/**
 * Marcar no mapa responde no toque. `input: null` apaga o registro (item do catálogo que voltou a
 * "não comecei"). As mudanças vão em fila, na ordem dos toques.
 */
export function useMarkSkill() {
  const queryClient = useQueryClient();
  const key = listKey('skills');
  return useMutation({
    scope: { id: 'dev-mark-skill' },
    mutationFn: async ({ id, input }: { id?: string; input: DevSkillInput | null }) => {
      if (!input) await api.delete(`/dev/skills/${id}`);
      else if (id) await api.put(`/dev/skills/${id}`, input, { schema: devSkillSchema });
      else await api.post('/dev/skills', input, { schema: devSkillSchema });
    },
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<DevSkill[]>(key);
      queryClient.setQueryData<DevSkill[]>(key, (skills = []) => {
        if (!input) return skills.filter((s) => s.id !== id);
        if (id) return skills.map((s) => (s.id === id ? { ...s, status: input.status } : s));
        return [
          ...skills,
          {
            ...input,
            id: `pending-${input.catalogKey ?? input.name}`,
            catalogKey: input.catalogKey ?? null,
            knownAt: null,
            createdAt: new Date().toISOString(),
          },
        ];
      });
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/**
 * "Quero estudar": acha a trilha de Estudos com o nome da área (ou cria) e põe o tópico nela, sem
 * repetir. As listas vêm direto do servidor, e os toques vão em fila, para nada sair em dobro.
 */
export function useWantToStudy() {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: 'dev-want-to-study' },
    mutationFn: async ({ area, name }: { area: SkillArea; name: string }) => {
      const tracks = await api.get('/studies/tracks', {
        query: { date: todayKey() },
        schema: z.array(studyTrackSchema),
      });
      let track = findTrack(tracks, SKILL_AREA_LABELS[area]);
      if (track) {
        const topics = await api.get('/studies/topics', { schema: z.array(studyTopicSchema) });
        if (hasTopic(topics, track.id, name)) return { added: false, track: track.name };
      } else {
        track = await api.post(
          '/studies/tracks',
          { name: SKILL_AREA_LABELS[area], color: AREA_COLORS[area] } satisfies StudyTrackInput,
          { schema: studyTrackSchema },
        );
      }
      await api.post(
        `/studies/tracks/${track.id}/topics`,
        { title: name } satisfies StudyTopicInput,
        { schema: studyTopicSchema },
      );
      return { added: true, track: track.name };
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['studies'] }),
  });
}
