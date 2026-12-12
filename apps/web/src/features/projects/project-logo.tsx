import type { Project } from '@ritmo/shared';
import { cn } from '@/lib/utils';
import { useProjectLogo } from './api';

/** O logo do projeto; sem logo, mostra as iniciais na cor da área. */
export function ProjectLogo({ project, color, className }: { project: Project; color: string; className?: string }) {
  const logo = useProjectLogo(project.id, project.logoUpdatedAt);
  const box = cn('flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl', className);

  if (logo.data) {
    return (
      <span className={cn(box, 'border border-border bg-card')}>
        <img src={logo.data} alt="" className="size-full object-contain" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(box, 'text-sm font-semibold')}
      style={{ backgroundColor: `color-mix(in oklab, ${color} 20%, var(--card))`, color }}
    >
      {initials(project.name)}
    </span>
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? words[0]![0]! + words[1]![0]! : name.trim().slice(0, 2);
  return letters.toUpperCase();
}
