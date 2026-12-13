import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Unplug } from 'lucide-react';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { githubActivityKey, githubKey, useConnectGitHub, useDisconnectGitHub, useGitHubStatus } from './github-api';
import { GitHubIcon } from './github-icon';

export function ConnectGitHubButton({ disabled = false, variant = 'outline' }: { disabled?: boolean; variant?: 'outline' | 'ghost' }) {
  const connect = useConnectGitHub();
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={disabled || connect.isPending}
      title={disabled ? 'Configure o GitHub App no servidor (veja docs/GITHUB.md).' : undefined}
      onClick={() =>
        connect.mutate(undefined, { onError: () => toast.error('Não foi possível iniciar a conexão com o GitHub.') })
      }
    >
      <GitHubIcon /> Conectar GitHub
    </Button>
  );
}

/** Topo da página de Projetos: "Conectar" ou, já conectado, só o ícone com um menu. */
export function GitHubConnect() {
  useGitHubReturn();
  const status = useGitHubStatus();
  const disconnect = useDisconnectGitHub();

  if (!status.data) return null;
  const { configured, connected, login, installUrl } = status.data;

  if (!connected) return <ConnectGitHubButton variant="ghost" disabled={!configured} />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`GitHub conectado como ${login}`} title={`GitHub: ${login}`}>
          <GitHubIcon className="size-5" />
          <span aria-hidden className="absolute bottom-1 right-1 size-2 rounded-full bg-success ring-2 ring-background" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          Conectado como <span className="font-semibold text-foreground">{login}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {installUrl ? (
          <DropdownMenuItem asChild>
            <a href={installUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden /> Escolher repositórios
            </a>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          variant="destructive"
          disabled={disconnect.isPending}
          onSelect={() =>
            disconnect.mutate(undefined, {
              onSuccess: () => toast.success('GitHub desconectado'),
              onError: () => toast.error('Não foi possível desconectar. Tente novamente.'),
            })
          }
        >
          <Unplug aria-hidden /> Desconectar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A API devolve o usuário em `/projetos?github=conectado|erro`: avisa e limpa o parâmetro. */
function useGitHubReturn() {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const result = params.get('github');

  useEffect(() => {
    if (result !== 'conectado' && result !== 'erro') return;
    if (result === 'conectado') {
      toast.success('GitHub conectado. Agora escolha os repositórios que o RITMO pode ler.');
      void queryClient.invalidateQueries({ queryKey: githubKey });
      void queryClient.invalidateQueries({ queryKey: githubActivityKey });
    } else {
      toast.error('Não foi possível conectar ao GitHub. Tente de novo.');
    }
    const next = new URLSearchParams(params);
    next.delete('github');
    setParams(next, { replace: true });
  }, [result, params, setParams, queryClient]);
}
