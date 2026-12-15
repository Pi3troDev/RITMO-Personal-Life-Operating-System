import {
  devBoardSchema,
  devBoardSummarySchema,
  type DevBoard,
  type DevBoardCreateInput,
  type DevBoardUpdateInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

const PATH = '/dev/boards';

const keys = {
  all: ['dev-boards'] as const,
  list: ['dev-boards', 'list'] as const,
  detail: (id: string) => ['dev-boards', 'detail', id] as const,
};

/**
 * Salvamentos ainda a caminho (ao fechar o editor). Reabrir o mesmo quadro espera por eles,
 * para não carregar a versão antiga e acusar um conflito que não existe.
 */
const pendingSaves = new Map<string, Promise<unknown>>();

export function trackSave(id: string, save: Promise<unknown>) {
  const tracked = save.catch(() => undefined);
  pendingSaves.set(id, tracked);
  void tracked.then(() => {
    if (pendingSaves.get(id) === tracked) pendingSaves.delete(id);
  });
}

export async function fetchBoard(id: string): Promise<DevBoard> {
  await pendingSaves.get(id);
  return api.get(`${PATH}/${encodeURIComponent(id)}`, { schema: devBoardSchema });
}

export function updateBoard(id: string, input: DevBoardUpdateInput): Promise<DevBoard> {
  return api.put(`${PATH}/${encodeURIComponent(id)}`, input, { schema: devBoardSchema });
}

export function refreshBoardList(client: QueryClient) {
  return client.invalidateQueries({ queryKey: keys.list });
}

export function useBoards() {
  return useQuery({
    queryKey: keys.list,
    queryFn: () => api.get(PATH, { schema: z.array(devBoardSummarySchema) }),
    staleTime: 0,
  });
}

/** O quadro aberto. Nunca vem do cache: editar uma cópia velha daria conflito ao salvar. */
export function useBoard(id: string) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: () => fetchBoard(id),
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useCreateBoard() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: DevBoardCreateInput) => api.post(PATH, input, { schema: devBoardSchema }),
    onSettled: () => refreshBoardList(client),
  });
}

/** O PUT substitui tudo, então renomear na lista busca o desenho antes. */
export function useRenameBoard() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const board = await fetchBoard(id);
      return updateBoard(id, { name, document: board.document, version: board.version });
    },
    onSettled: () => refreshBoardList(client),
  });
}

export function useDeleteBoard() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${PATH}/${encodeURIComponent(id)}`),
    onSettled: () => refreshBoardList(client),
  });
}
