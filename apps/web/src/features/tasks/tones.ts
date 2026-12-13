import type { TaskPriority, TaskStatus } from '@ritmo/shared';
import {
  ChevronDown,
  ChevronsUp,
  CircleCheckBig,
  CirclePlay,
  Equal,
  Eye,
  Flame,
  Layers,
  ListTodo,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';

/**
 * CSS variables derived from one design token, so both themes follow from tokens.css:
 * `--tone` for marks, `--tone-ink` for text (pulled towards the foreground to keep contrast),
 * `--tone-soft` for chips, `--tone-wash` for surfaces and `--tone-line` for outlines.
 */
export function toneStyle(token: string): CSSProperties {
  const tone = `var(--${token})`;
  return {
    '--tone': tone,
    '--tone-ink': `color-mix(in oklab, ${tone} 68%, var(--foreground))`,
    '--tone-soft': `color-mix(in oklab, ${tone} 15%, transparent)`,
    '--tone-wash': `color-mix(in oklab, ${tone} 7%, var(--background))`,
    '--tone-line': `color-mix(in oklab, ${tone} 34%, var(--background))`,
  } as CSSProperties;
}

/** Column identity follows the status category, because column names can be edited. */
export const COLUMN_TONES: Record<TaskStatus, { token: string; icon: LucideIcon; empty: string }> = {
  backlog: { token: 'violet', icon: Layers, empty: 'Ideias para depois ficam aqui.' },
  todo: { token: 'sky', icon: ListTodo, empty: 'Nada na fila por enquanto.' },
  in_progress: { token: 'amber', icon: CirclePlay, empty: 'Puxe um cartão para começar.' },
  in_review: { token: 'cyan', icon: Eye, empty: 'Nada esperando revisão.' },
  done: { token: 'success', icon: CircleCheckBig, empty: 'O que você concluir aparece aqui.' },
};

export const PRIORITY_TONES: Record<Exclude<TaskPriority, 'none'>, { token: string; icon: LucideIcon }> = {
  low: { token: 'muted-foreground', icon: ChevronDown },
  medium: { token: 'info', icon: Equal },
  high: { token: 'warning', icon: ChevronsUp },
  urgent: { token: 'destructive', icon: Flame },
};
