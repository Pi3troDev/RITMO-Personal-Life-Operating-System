import {
  projectSchema,
  taskSchema,
  type CreateProjectInput,
  type UpdateProjectInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

export function useProjects() {
  return useQuery({
    queryKey: ['projects', 'list'],
    queryFn: () => api.get('/projects', { schema: z.array(projectSchema) }),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: () => api.get(`/projects/${id}`, { schema: projectSchema }),
  });
}

export function useProjectTasks(projectId: string) {
  return useQuery({
    queryKey: ['tasks', 'project', projectId],
    queryFn: () => api.get('/tasks', { query: { projectId }, schema: z.array(taskSchema) }),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => api.post('/projects', input, { schema: projectSchema }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateProjectInput & { id: string }) =>
      api.patch(`/projects/${id}`, input, { schema: projectSchema }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}

/** Limite do logo (igual ao da API). */
export const MAX_LOGO_BYTES = 1024 * 1024;
export const LOGO_TYPES = 'image/png,image/jpeg,image/webp';

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

/** Envia um logo novo, ou remove o atual quando `file` é `null`. */
export function useSaveLogo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File | null }) => {
      if (!file) return void (await api.delete(`/projects/${id}/logo`));
      const form = new FormData();
      form.append('file', file);
      await api.put(`/projects/${id}/logo`, form);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}

/**
 * O logo como "data URL". A rota exige login, então a imagem é baixada com o token e só depois
 * mostrada. `version` muda quando um logo novo é enviado, o que força baixar de novo.
 */
export function useProjectLogo(id: string, version: string | null) {
  return useQuery({
    queryKey: ['project-logo', id, version],
    queryFn: async () => toDataUrl(await api.blob(`/projects/${id}/logo`)),
    enabled: version !== null,
    staleTime: Infinity,
  });
}

export function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler a imagem'));
    reader.readAsDataURL(blob);
  });
}
