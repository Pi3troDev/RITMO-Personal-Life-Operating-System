import type { GitHubActivity } from '@ritmo/shared';
import { CircleCheck, CircleSlash, CircleX, LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { timeAgo, tint } from './github-format';

export type CiRun = NonNullable<GitHubActivity['runs']>[number];

/** O resultado da última execução do GitHub Actions, sempre com ícone e texto. */
export function CiStatus({ run }: { run: CiRun }) {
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
