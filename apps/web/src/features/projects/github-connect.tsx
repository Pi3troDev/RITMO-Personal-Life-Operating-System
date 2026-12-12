import { useQueryClient } from '@tanstack/react-query';
import { GitBranch, Unplug } from 'lucide-react';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { githubActivityKey, githubKey, useConnectGitHub, useDisconnectGitHub, useGitHubStatus } from './github-api';

export function ConnectGitHubButton({ disabled = false }: { disabled?: boolean }) {
  const connect = useConnectGitHub();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || connect.isPending}
      title={disabled ? 'Configure o GitHub App no servidor (veja docs/GITHUB.md).' : undefined}
      onClick={() =>
        connect.mutate(undefined, { onError: () => toast.error('Não foi possível iniciar a conexão com o GitHub.') })
      }
    >
      <GitBranch aria-hidden /> Conectar GitHub
    </Button>
  );
}

/** Botão do topo da página de Projetos: conectar, ou a situação "conectado" com opção de sair. */
export function GitHubConnect() {
  useGitHubReturn();
  const status = useGitHubStatus();
  const disconnect = useDisconnectGitHub();

  if (!status.data) return null;
  const { configured, connected, login, installUrl } = status.data;

  if (!connected) return <ConnectGitHubButton disabled={!configured} />;
  return (
    <div
      className="flex items-center gap-1.5 rounded-md border border-border py-0.5 pl-2 pr-0.5 text-xs"
      title={`GitHub conectado como ${login}`}
    >
      <GitBranch aria-hidden className="size-3.5" />
      {installUrl ? (
        <a href={installUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:underline">
          Repositórios
        </a>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        className="size-6"
        aria-label="Desconectar do GitHub"
        title="Desconectar"
        disabled={disconnect.isPending}
        onClick={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success('GitHub desconectado'),
            onError: () => toast.error('Não foi possível desconectar. Tente novamente.'),
          })
        }
      >
        <Unplug aria-hidden />
      </Button>
    </div>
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
