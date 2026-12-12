import { Unplug } from 'lucide-react';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DEMO_MODE } from '@/lib/env';
import { GoogleCalendarIcon } from './google-calendar-icon';
import { googleKey, useConnectGoogle, useDisconnectGoogle, useGoogleStatus } from './google-api';

/**
 * Botão "Conectar ao Google" da Agenda. Mostra três estados: sem credenciais no servidor (desativado,
 * com dica), pronto para conectar, e conectado (com a conta e a opção de desconectar).
 */
export function GoogleConnect() {
  useGoogleReturn();
  const status = useGoogleStatus(!DEMO_MODE);
  const connect = useConnectGoogle();
  const disconnect = useDisconnectGoogle();

  // O modo demonstração não tem backend, então não há o que conectar.
  if (DEMO_MODE || !status.data) return null;
  const { configured, connected, email } = status.data;

  if (connected) {
    return (
      <div
        className="flex items-center gap-1.5 rounded-md border border-border py-0.5 pl-2 pr-0.5 text-xs"
        title={email ? `Google Calendar conectado como ${email}` : 'Google Calendar conectado'}
      >
        <GoogleCalendarIcon />
        <span className="text-muted-foreground">Conectado</span>
        <Button
          variant="ghost"
          size="icon"
          className="size-6"
          aria-label="Desconectar do Google Calendar"
          title="Desconectar"
          disabled={disconnect.isPending}
          onClick={() =>
            disconnect.mutate(undefined, {
              onSuccess: () => toast.success('Google desconectado'),
              onError: () => toast.error('Não foi possível desconectar. Tente novamente.'),
            })
          }
        >
          <Unplug aria-hidden />
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!configured || connect.isPending}
      title={configured ? undefined : 'Configure as credenciais do Google no servidor (veja docs/GOOGLE_CALENDAR.md).'}
      onClick={() =>
        connect.mutate(undefined, {
          onError: () => toast.error('Não foi possível iniciar a conexão com o Google.'),
        })
      }
    >
      <GoogleCalendarIcon /> Google Calendar
    </Button>
  );
}

/**
 * Quando o Google devolve o usuário, a API redireciona para `/agenda?google=conectado|erro`. Mostra o
 * aviso, atualiza a agenda e limpa o parâmetro para o aviso não repetir ao recarregar.
 */
function useGoogleReturn() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const result = params.get('google');

  useEffect(() => {
    if (result !== 'conectado' && result !== 'erro') return;
    if (result === 'conectado') {
      toast.success('Google Calendar conectado. Seus eventos já aparecem na Agenda.');
      void queryClient.invalidateQueries({ queryKey: googleKey });
      void queryClient.invalidateQueries({ queryKey: ['agenda'] });
    } else {
      toast.error('Não foi possível conectar ao Google. Tente de novo.');
    }
    const next = new URLSearchParams(params);
    next.delete('google');
    setParams(next, { replace: true });
  }, [result, params, setParams, queryClient]);
}
