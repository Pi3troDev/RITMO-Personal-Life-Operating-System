import { googleAuthorizeSchema, googleStatusSchema } from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/http';

export const googleKey = ['integrations', 'google'] as const;

/** Situação da conexão com o Google (configurado no servidor? conectado? qual conta?). */
export function useGoogleStatus(enabled = true) {
  return useQuery({
    queryKey: googleKey,
    queryFn: () => api.get('/integrations/google', { schema: googleStatusSchema }),
    enabled,
    staleTime: 60_000,
  });
}

/**
 * Pede à API o endereço da tela de consentimento do Google e leva o navegador até lá. Depois de
 * aprovar, o Google volta para a API, que redireciona para `/agenda?google=conectado`.
 */
export function useConnectGoogle() {
  return useMutation({
    mutationFn: () => api.post('/integrations/google/authorize', undefined, { schema: googleAuthorizeSchema }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
}

export function useDisconnectGoogle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete('/integrations/google'),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: googleKey });
      void queryClient.invalidateQueries({ queryKey: ['agenda'] });
    },
  });
}
