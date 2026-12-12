import { githubActivitySchema, githubAuthorizeSchema, githubStatusSchema } from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/http';
import { DEMO_MODE } from '@/lib/env';

export const githubKey = ['integrations', 'github'] as const;
export const githubActivityKey = ['github-activity'] as const;

export function useGitHubStatus() {
  return useQuery({
    queryKey: githubKey,
    queryFn: () => api.get('/integrations/github', { schema: githubStatusSchema }),
    enabled: !DEMO_MODE, // o modo demonstração não tem backend
    staleTime: 60_000,
  });
}

/** Commits, PRs, issues e CI do repositório do projeto. A chave muda se o link do repositório mudar. */
export function useProjectActivity(projectId: string, repositoryUrl: string | null) {
  return useQuery({
    queryKey: [...githubActivityKey, projectId, repositoryUrl],
    queryFn: () => api.get(`/projects/${projectId}/github`, { schema: githubActivitySchema }),
    enabled: !DEMO_MODE,
    staleTime: 60_000,
  });
}

/** Leva o navegador à tela de autorização; o GitHub volta para `/projetos?github=conectado`. */
export function useConnectGitHub() {
  return useMutation({
    mutationFn: () => api.post('/integrations/github/authorize', undefined, { schema: githubAuthorizeSchema }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
}

export function useDisconnectGitHub() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete('/integrations/github'),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: githubKey });
      queryClient.removeQueries({ queryKey: githubActivityKey });
    },
  });
}
