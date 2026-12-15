import { githubActivitySchema, type GitHubActivity } from '@ritmo/shared';
import { useQueries } from '@tanstack/react-query';
import { GitCommitHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import { useProjects } from '@/features/projects/api';
import { api } from '@/lib/http';

const MAX_REPOS = 8;

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : '';

/** A atividade recente dos repositórios ligados aos seus projetos, num lugar só. */
export function GithubView() {
  const projects = useProjects();
  const linked = (projects.data ?? []).filter((p) => p.repositoryUrl).slice(0, MAX_REPOS);
  const results = useQueries({
    queries: linked.map((p) => ({
      queryKey: ['projects', p.id, 'github'],
      queryFn: () => api.get(`/projects/${p.id}/github`, { schema: githubActivitySchema }),
      staleTime: 60_000,
    })),
  });

  if (projects.isPending) return <p className="text-muted-foreground">Carregando…</p>;
  if (linked.length === 0) {
    return (
      <p className="surface p-6 text-muted-foreground">
        Nenhum projeto com repositório. Coloque o link do GitHub num{' '}
        <Link className="text-primary underline" to="/projetos">
          projeto
        </Link>{' '}
        e ele aparece aqui.
      </p>
    );
  }

  const repos = linked.map((project, i) => ({
    project,
    data: results[i]?.data as GitHubActivity | undefined,
  }));
  const commits = repos
    .flatMap((r) => (r.data?.commits ?? []).map((c) => ({ ...c, repo: r.project.name })))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, 15);
  const disconnected = repos.some((r) => r.data?.state === 'not_connected');

  return (
    <div className="space-y-6">
      {disconnected ? (
        <p className="surface p-4 text-sm">
          O GitHub não está conectado. Conecte em{' '}
          <Link className="text-primary underline" to="/configuracoes">
            Configurações
          </Link>
          .
        </p>
      ) : null}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {repos.map(({ project, data }) => (
          <li key={project.id} className="surface space-y-2 p-4">
            <Link className="font-semibold hover:underline" to={`/projetos/${project.id}`}>
              {project.name}
            </Link>
            {!data ? (
              <p className="text-sm text-muted-foreground">Lendo…</p>
            ) : data.state !== 'ok' ? (
              <p className="text-sm text-muted-foreground">Sem acesso à atividade agora.</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                PRs abertos: {data.pullRequests?.length ?? '–'} · Issues: {data.issues?.length ?? '–'}
                {data.runs?.[0] ? ` · CI: ${data.runs[0].conclusion ?? data.runs[0].status}` : ''}
              </p>
            )}
          </li>
        ))}
      </ul>
      <section className="surface p-4" aria-label="Commits recentes">
        <h2 className="mb-3 font-semibold">Commits recentes</h2>
        {commits.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nada para mostrar ainda.</p>
        ) : (
          <ul className="space-y-2">
            {commits.map((c) => (
              <li key={`${c.repo}-${c.sha}`} className="flex items-start gap-2 text-sm">
                <GitCommitHorizontal className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1 break-words">
                  {c.url ? (
                    <a className="hover:underline" href={c.url} target="_blank" rel="noopener noreferrer">
                      {c.message}
                    </a>
                  ) : (
                    c.message
                  )}
                  <span className="block text-xs text-muted-foreground">
                    {c.repo} · {c.author} · {day(c.date)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
