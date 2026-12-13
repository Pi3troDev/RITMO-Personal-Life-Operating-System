import type { Project } from '@ritmo/shared';
import { ExternalLink, GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GitHubIcon } from './github-icon';

/** Links externos do projeto (site e repositório). Não renderiza nada se não houver. */
export function ProjectLinks({ project, className }: { project: Project; className?: string }) {
  const links = [
    { url: project.siteUrl, label: 'Site', icon: ExternalLink },
    { url: project.repositoryUrl, label: 'Repositório', icon: isGitHub(project.repositoryUrl) ? GitHubIcon : GitBranch },
  ].filter((link): link is typeof link & { url: string } => isWebUrl(link.url));

  if (links.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {links.map(({ url, label, icon: Icon }) => (
        <a
          key={label}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          title={url}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <Icon className="size-3.5" aria-hidden />
          {label}
        </a>
      ))}
    </div>
  );
}

function isGitHub(url: string | null): boolean {
  return !!url && /^https:\/\/(www\.)?github\.com\//i.test(url);
}

/** Segunda barreira (a API já recusa): só vira link o que for `http`/`https`. */
function isWebUrl(url: string | null): boolean {
  return !!url && /^https?:\/\//i.test(url);
}
