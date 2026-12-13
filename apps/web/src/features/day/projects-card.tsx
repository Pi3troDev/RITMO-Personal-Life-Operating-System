import type { Project } from '@ritmo/shared';
import { ArrowUpRight, FolderKanban, GitCommitHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/shared/progress';
import { useAreaMap } from '@/features/areas/api';
import { useProjects } from '@/features/projects/api';
import { CiStatus } from '@/features/projects/ci-status';
import { useGitHubStatus, useProjectActivity } from '@/features/projects/github-api';
import { summarizeCommit, timeAgo } from '@/features/projects/github-format';
import { ProjectLogo } from '@/features/projects/project-logo';
import { areaColorVar } from '@/lib/area-color';

/** Só os primeiros: cada um com repositório gera chamadas ao GitHub. */
const MAX_PROJECTS = 3;

/** Último commit e CI. Só é montado com o GitHub conectado; o resto fica na página do projeto. */
function Repository({ project }: { project: Project }) {
  const { data } = useProjectActivity(project.id, project.repositoryUrl);
  if (data?.state !== 'ok') return null;
  const commit = data.commits?.[0];
  const run = data.runs?.[0];
  if (!commit && !run) return null;

  return (
    <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
      {commit?.message ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <GitCommitHorizontal className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-foreground" title={commit.message}>
            {summarizeCommit(commit.message).text}
          </span>
          <span className="shrink-0">{timeAgo(commit.date)}</span>
        </p>
      ) : null}
      {run ? <CiStatus run={run} /> : null}
    </div>
  );
}

export function ProjectsCard() {
  const { data: projects } = useProjects();
  const { data: github } = useGitHubStatus();
  const areas = useAreaMap();
  const active = (projects ?? []).filter((p) => p.status === 'active').slice(0, MAX_PROJECTS);
  if (active.length === 0) return null;

  return (
    <section aria-labelledby="day-projects-title" className="surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="day-projects-title" className="flex items-center gap-2 text-sm font-semibold">
          <FolderKanban className="size-4 text-[var(--coral)]" aria-hidden />
          Projetos em andamento
        </h2>
        <Link to="/projetos" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          Ver todos
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {active.map((project) => {
          const color = areaColorVar(project.areaId ? areas.get(project.areaId)?.color : undefined);
          return (
            <li key={project.id} className="rounded-2xl border border-border/70 bg-card/60 p-3">
              <div className="flex items-center gap-3">
                <ProjectLogo project={project} color={color} className="size-10" />
                <div className="min-w-0 flex-1">
                  <Link to={`/projetos/${project.id}`} className="block truncate text-sm font-semibold hover:underline">
                    {project.name}
                  </Link>
                  <p className="text-xs text-muted-foreground tabular">
                    {project.openTaskCount} {project.openTaskCount === 1 ? 'tarefa aberta' : 'tarefas abertas'}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular">{Math.round(project.progress)}%</span>
              </div>
              <ProgressBar value={project.progress} className="mt-3 h-1.5" color={color} label={`Progresso de ${project.name}`} />
              {github?.connected && project.repositoryUrl ? <Repository project={project} /> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
