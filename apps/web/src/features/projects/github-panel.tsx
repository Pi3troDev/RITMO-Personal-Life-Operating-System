import type { GitHubActivity, GitHubItem, Project } from '@ritmo/shared';
import {
  ArrowUpRight,
  CircleCheck,
  CircleDot,
  CircleSlash,
  CircleX,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestDraft,
  LoaderCircle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DEMO_MODE } from '@/lib/env';
import { cn } from '@/lib/utils';
import { useProjectActivity } from './github-api';
import { ConnectGitHubButton } from './github-connect';
import { authorColor, summarizeCommit, timeAgo, tint } from './github-format';
import { GitHubIcon } from './github-icon';

/** Quantos itens aparecem antes do "Mostrar mais". */
const PREVIEW = 5;
/** A API devolve no máximo esta quantidade de cada lista. */
const API_LIMIT = 10;

/** A parte do GitHub na página do projeto. */
export function GitHubPanel({ project }: { project: Project }) {
  const activity = useProjectActivity(project.id, project.repositoryUrl);

  if (DEMO_MODE) return null;
  const retry = () => void activity.refetch();
  return (
    <section aria-labelledby="project-github" className="mt-8">
      <h2 id="project-github" className="sr-only">
        GitHub
      </h2>
      {activity.isPending ? <RowsSkeleton rows={3} /> : null}
      {activity.isError ? <Notice retry={retry}>Não foi possível ler o GitHub agora.</Notice> : null}
      {activity.data ? (
        <Activity data={activity.data} retry={retry} refreshing={activity.isFetching} />
      ) : null}
    </section>
  );
}

function Activity({ data, retry, refreshing }: { data: GitHubActivity; retry: () => void; refreshing: boolean }) {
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
      return <Repository data={data} retry={retry} refreshing={refreshing} />;
  }
}

function Notice({ children, action, retry }: { children: ReactNode; action?: ReactNode; retry?: () => void }) {
  return (
    <div className="surface flex flex-wrap items-center gap-3 p-4 text-sm text-muted-foreground">
      <GitHubIcon className="size-5" />
      <p className="min-w-0 flex-1">{children}</p>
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

function Repository({ data, retry, refreshing }: { data: GitHubActivity; retry: () => void; refreshing: boolean }) {
  const { repository, commits, pullRequests, issues, runs } = data;
  const [owner, name] = repository?.fullName.split('/') ?? [];
  const run = runs?.[0];
  const base = repository?.url;
  return (
    <div className="surface overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b border-border p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-foreground text-background">
          <GitHubIcon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {owner}
            {repository?.privateRepo ? (
              <span className="inline-flex items-center gap-1">
                <Lock aria-hidden className="size-3" /> privado
              </span>
            ) : null}
          </p>
          {base ? (
            <a href={base} target="_blank" rel="noopener noreferrer" className="group inline-flex max-w-full items-center gap-1 font-semibold">
              <span className="truncate group-hover:underline">{name}</span>
              <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            </a>
          ) : (
            <p className="truncate font-semibold">{name}</p>
          )}
        </div>
        {run ? <CiStatus run={run} /> : null}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Atualizar dados do GitHub"
          title="Atualizar"
          disabled={refreshing}
          onClick={retry}
        >
          <RefreshCw aria-hidden className={cn(refreshing && 'motion-safe:animate-spin')} />
        </Button>
      </header>

      <Tabs defaultValue="commits" className="gap-0 p-2">
        <TabsList className="mx-2 mt-2">
          <Tab value="commits" icon={<GitCommitHorizontal aria-hidden />} label="Commits" />
          <Tab value="pulls" icon={<GitPullRequest aria-hidden />} label="Pull requests" count={pullRequests?.length} color="var(--success)" />
          <Tab value="issues" icon={<CircleDot aria-hidden />} label="Issues" count={issues?.length} color="var(--amber)" />
        </TabsList>
        <List
          value="commits"
          rows={commits?.map((commit) => <CommitRow key={commit.sha} commit={commit} />) ?? null}
          empty="Nenhum commit ainda."
          more={base ? `${base}/commits` : null}
        />
        <List
          value="pulls"
          rows={pullRequests?.map((item) => <ItemRow key={item.number} item={item} kind="pull" />) ?? null}
          empty="Nenhum PR aberto. Tudo mesclado."
          more={base ? `${base}/pulls` : null}
        />
        <List
          value="issues"
          rows={issues?.map((item) => <ItemRow key={item.number} item={item} kind="issue" />) ?? null}
          empty="Nenhuma issue aberta."
          more={base ? `${base}/issues` : null}
        />
      </Tabs>
    </div>
  );
}

function Tab({ value, icon, label, count, color }: { value: string; icon: ReactNode; label: string; count?: number; color?: string }) {
  return (
    <TabsTrigger value={value} className="gap-1.5 px-2.5">
      {icon}
      <span className="max-sm:sr-only">{label}</span>
      {count && color ? (
        <span className="rounded-full px-1.5 text-[11px] font-semibold tabular" style={tint(color)}>
          {count >= API_LIMIT ? `${API_LIMIT}+` : count}
        </span>
      ) : null}
    </TabsTrigger>
  );
}

function List({ value, rows, empty, more }: { value: string; rows: ReactNode[] | null; empty: string; more: string | null }) {
  const [all, setAll] = useState(false);
  return (
    <TabsContent value={value} className="mt-1">
      {rows === null ? (
        <p className="px-3 py-6 text-center text-sm text-muted-foreground">Indisponível: o app não tem essa permissão.</p>
      ) : rows.length === 0 ? (
        <p className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-muted-foreground">
          <CircleCheck aria-hidden className="size-4 text-success" /> {empty}
        </p>
      ) : (
        <ul>{all ? rows : rows.slice(0, PREVIEW)}</ul>
      )}
      {rows && rows.length > 0 ? (
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          {rows.length > PREVIEW ? (
            <Button variant="ghost" size="sm" onClick={() => setAll(!all)}>
              {all ? 'Mostrar menos' : `Mostrar mais ${rows.length - PREVIEW}`}
            </Button>
          ) : (
            <span />
          )}
          {more ? (
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
              <a href={more} target="_blank" rel="noopener noreferrer">
                Ver no GitHub <ArrowUpRight aria-hidden />
              </a>
            </Button>
          ) : null}
        </div>
      ) : null}
    </TabsContent>
  );
}

type Commit = NonNullable<GitHubActivity['commits']>[number];

function CommitRow({ commit }: { commit: Commit }) {
  const summary = summarizeCommit(commit.message || commit.sha);
  const author = commit.author ?? '?';
  return (
    <Row
      url={commit.url}
      mark={
        <Mark color={summary.merge ? 'var(--violet)' : authorColor(author)}>
          {summary.merge ? <GitMerge aria-hidden className="size-4" /> : author.slice(0, 1).toUpperCase()}
        </Mark>
      }
      title={
        <>
          {summary.type && summary.color ? (
            <span className="mr-2 rounded-md px-1.5 py-0.5 text-[11px] font-semibold" style={tint(summary.color)}>
              {summary.type}
            </span>
          ) : null}
          {summary.text}
        </>
      }
      meta={[commit.author, timeAgo(commit.date)]}
      aside={<code className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground max-sm:hidden">{commit.sha}</code>}
    />
  );
}

function ItemRow({ item, kind }: { item: GitHubItem; kind: 'pull' | 'issue' }) {
  const Icon = kind === 'issue' ? CircleDot : item.draft ? GitPullRequestDraft : GitPullRequest;
  const color = item.draft ? 'var(--muted-foreground)' : kind === 'issue' ? 'var(--amber)' : 'var(--success)';
  return (
    <Row
      url={item.url}
      mark={
        <Mark color={color}>
          <Icon aria-hidden className="size-4" />
        </Mark>
      }
      title={item.title ?? `#${item.number}`}
      meta={[`#${item.number}`, item.author, timeAgo(item.createdAt)]}
      aside={
        item.draft ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">rascunho</span> : null
      }
    />
  );
}

function Mark({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold" style={tint(color)}>
      {children}
    </span>
  );
}

function Row({ url, mark, title, meta, aside }: { url: string | null; mark: ReactNode; title: ReactNode; meta: (string | null)[]; aside: ReactNode }) {
  const content = (
    <>
      {mark}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{meta.filter(Boolean).join(' · ')}</span>
      </span>
      {aside}
    </>
  );
  const style = 'flex items-center gap-3 rounded-xl px-2 py-2';
  return (
    <li>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className={cn(style, 'hover:bg-muted/60')}>
          {content}
        </a>
      ) : (
        <div className={style}>{content}</div>
      )}
    </li>
  );
}

function CiStatus({ run }: { run: NonNullable<GitHubActivity['runs']>[number] }) {
  const running = run.status !== 'completed';
  const passed = !running && run.conclusion === 'success';
  const failed = !running && (run.conclusion === 'failure' || run.conclusion === 'timed_out');
  const [label, Icon, color] = running
    ? (['CI rodando', LoaderCircle, 'var(--warning)'] as const)
    : passed
      ? (['CI passou', CircleCheck, 'var(--success)'] as const)
      : failed
        ? (['CI falhou', CircleX, 'var(--destructive)'] as const)
        : (['CI sem resultado', CircleSlash, 'var(--muted-foreground)'] as const);
  const title = [run.name, run.branch, timeAgo(run.createdAt)].filter(Boolean).join(' · ');
  const pill = (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={tint(color)}>
      <Icon aria-hidden className={cn('size-3.5', running && 'motion-safe:animate-spin')} />
      {label}
    </span>
  );
  return run.url ? (
    <a href={run.url} target="_blank" rel="noopener noreferrer" title={title}>
      {pill}
    </a>
  ) : (
    <span title={title}>{pill}</span>
  );
}
