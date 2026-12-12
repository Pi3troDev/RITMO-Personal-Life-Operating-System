import type { GitHubActivity, GitHubItem, Project } from '@ritmo/shared';
import { CircleDot, ExternalLink, GitCommitHorizontal, GitPullRequest, type LucideIcon, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { formatShortDate } from '@/lib/dates';
import { DEMO_MODE } from '@/lib/env';
import { cn } from '@/lib/utils';
import { useProjectActivity } from './github-api';
import { ConnectGitHubButton } from './github-connect';

/** A parte do GitHub na página do projeto. */
export function GitHubPanel({ project }: { project: Project }) {
  const activity = useProjectActivity(project.id, project.repositoryUrl);

  if (DEMO_MODE) return null;
  return (
    <section aria-labelledby="project-github" className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="project-github" className="text-sm font-semibold">
          GitHub
        </h2>
        {activity.data?.state === 'ok' ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="Atualizar dados do GitHub"
            title="Atualizar"
            disabled={activity.isFetching}
            onClick={() => void activity.refetch()}
          >
            <RefreshCw aria-hidden className={cn(activity.isFetching && 'animate-spin')} />
          </Button>
        ) : null}
      </div>
      {activity.isPending ? <RowsSkeleton rows={2} /> : null}
      {activity.isError ? <Notice retry={() => void activity.refetch()}>Não foi possível ler o GitHub agora.</Notice> : null}
      {activity.data ? <Activity data={activity.data} retry={() => void activity.refetch()} /> : null}
    </section>
  );
}

function Activity({ data, retry }: { data: GitHubActivity; retry: () => void }) {
  switch (data.state) {
    case 'not_configured':
      return <Notice>A integração com o GitHub não está configurada neste servidor (veja docs/GITHUB.md).</Notice>;
    case 'no_repository':
      return <Notice>Adicione o link do repositório no projeto (ícone de lápis) para ver commits e PRs aqui.</Notice>;
    case 'not_connected':
      return (
        <Notice action={<ConnectGitHubButton />}>Conecte seu GitHub para ver commits, PRs, issues e o CI aqui.</Notice>
      );
    case 'no_access':
      return (
        <Notice
          retry={retry}
          action={
            data.installUrl ? (
              <Button asChild variant="outline" size="sm">
                <a href={data.installUrl} target="_blank" rel="noopener noreferrer">
                  Escolher repositórios
                </a>
              </Button>
            ) : null
          }
        >
          O RITMO não tem acesso a este repositório. Libere-o no GitHub e tente de novo.
        </Notice>
      );
    case 'unavailable':
      return <Notice retry={retry}>O GitHub não respondeu como esperado. Tente daqui a pouco.</Notice>;
    default:
      return <Repository data={data} />;
  }
}

function Notice({ children, action, retry }: { children: ReactNode; action?: ReactNode; retry?: () => void }) {
  return (
    <div className="surface flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-muted-foreground">
      <p>{children}</p>
      <div className="flex items-center gap-2">
        {action}
        {retry ? (
          <Button variant="ghost" size="sm" onClick={retry}>
            Tentar de novo
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function Repository({ data }: { data: GitHubActivity }) {
  const { repository, commits, pullRequests, issues, runs } = data;
  const run = runs?.[0];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <ExternalItem url={repository?.url ?? null} className="font-medium">
          {repository?.fullName}
        </ExternalItem>
        {repository?.privateRepo ? <Badge>privado</Badge> : null}
        {run ? <CiBadge run={run} /> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Column title="Últimos commits" icon={GitCommitHorizontal} items={commits} empty="Nenhum commit ainda.">
          {commits?.map((commit) => (
            <Row
              key={commit.sha}
              url={commit.url}
              title={commit.message || commit.sha}
              meta={[commit.sha, commit.author, when(commit.date)]}
            />
          ))}
        </Column>
        <Column title="Pull requests abertos" icon={GitPullRequest} items={pullRequests} empty="Nenhum PR aberto.">
          {pullRequests?.map((pull) => <ItemRow key={pull.number} item={pull} />)}
        </Column>
        <Column title="Issues abertas" icon={CircleDot} items={issues} empty="Nenhuma issue aberta.">
          {issues?.map((issue) => <ItemRow key={issue.number} item={issue} />)}
        </Column>
      </div>
    </div>
  );
}

function Column({
  title,
  icon: Icon,
  items,
  empty,
  children,
}: {
  title: string;
  icon: LucideIcon;
  items: unknown[] | null;
  empty: string;
  children: ReactNode;
}) {
  return (
    <div className="surface min-w-0 p-3">
      <h3 className="mb-1 flex items-center gap-2 px-1 py-1 text-xs font-semibold text-muted-foreground">
        <Icon aria-hidden className="size-3.5" /> {title}
      </h3>
      {items === null ? (
        <p className="px-1 py-2 text-xs text-muted-foreground">Indisponível (o app não tem essa permissão).</p>
      ) : items.length === 0 ? (
        <p className="px-1 py-2 text-xs text-muted-foreground">{empty}</p>
      ) : (
        <ul>{children}</ul>
      )}
    </div>
  );
}

function ItemRow({ item }: { item: GitHubItem }) {
  return (
    <Row
      url={item.url}
      title={item.title ?? `#${item.number}`}
      meta={[`#${item.number}`, item.draft ? 'rascunho' : null, item.author, when(item.createdAt)]}
    />
  );
}

function Row({ url, title, meta }: { url: string | null; title: string; meta: (string | null)[] }) {
  return (
    <li className="rounded-lg px-1 py-1.5 hover:bg-muted/50">
      <ExternalItem url={url} className="line-clamp-2 text-sm leading-snug">
        {title}
      </ExternalItem>
      <p className="mt-0.5 truncate text-xs text-muted-foreground">{meta.filter(Boolean).join(' · ')}</p>
    </li>
  );
}

function ExternalItem({ url, className, children }: { url: string | null; className?: string; children: ReactNode }) {
  if (!url) return <span className={className}>{children}</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cn('hover:underline', className)}>
      {children}
    </a>
  );
}

function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('rounded-full bg-muted px-2 py-0.5 text-[11px]', className)}>{children}</span>;
}

function CiBadge({ run }: { run: NonNullable<GitHubActivity['runs']>[number] }) {
  const running = run.status !== 'completed';
  const passed = run.conclusion === 'success';
  const failed = run.conclusion === 'failure' || run.conclusion === 'timed_out';
  const label = running ? 'CI em andamento' : passed ? 'CI passou' : failed ? 'CI falhou' : 'CI sem resultado';
  return (
    <ExternalItem url={run.url} className="inline-flex items-center gap-1.5">
      <Badge className={cn(passed && 'bg-primary-soft', failed && 'bg-destructive/15 text-destructive')}>{label}</Badge>
      <span className="text-xs text-muted-foreground">{[run.branch, when(run.createdAt)].filter(Boolean).join(' · ')}</span>
      <ExternalLink aria-hidden className="size-3 text-muted-foreground" />
    </ExternalItem>
  );
}

function when(iso: string | null) {
  return iso ? formatShortDate(new Date(iso)) : null;
}
