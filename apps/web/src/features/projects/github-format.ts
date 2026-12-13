import { formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/** Transforma a primeira linha de um commit em algo mais fácil de ler que o texto cru. */

const TYPE_COLORS: Record<string, string> = {
  feat: 'var(--primary)',
  fix: 'var(--coral)',
  docs: 'var(--sky)',
  style: 'var(--sky)',
  refactor: 'var(--violet)',
  test: 'var(--violet)',
  perf: 'var(--amber)',
  build: 'var(--amber)',
  ci: 'var(--amber)',
  chore: 'var(--muted-foreground)',
};

export type CommitSummary = {
  /** `feat`, `fix`… quando a mensagem segue o padrão "tipo: texto". */
  type: string | null;
  color: string | null;
  text: string;
  /** Commit que junta um pull request. */
  merge: boolean;
};

export function summarizeCommit(message: string): CommitSummary {
  const merge = /^Merge pull request #(\d+) from [^/]+\/(.+)$/.exec(message);
  if (merge) return { type: null, color: null, text: `PR #${merge[1]} mesclado · ${merge[2]}`, merge: true };

  const match = /^(\w+)(?:\(([^)]*)\))?!?:\s*(.+)$/.exec(message);
  const color = match ? TYPE_COLORS[match[1]!.toLowerCase()] : undefined;
  if (!match || !color) return { type: null, color: null, text: message, merge: false };
  const scope = match[2] ? `${match[2]}: ` : '';
  return { type: match[1]!.toLowerCase(), color, text: scope + match[3]!, merge: false };
}

const AUTHOR_COLORS = ['var(--violet)', 'var(--sky)', 'var(--coral)', 'var(--amber)', 'var(--primary)'];

/** A mesma pessoa sempre recebe a mesma cor. */
export function authorColor(name: string): string {
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return AUTHOR_COLORS[sum % AUTHOR_COLORS.length]!;
}

/** Fundo suave e texto legível a partir de uma cor do tema. */
export function tint(color: string) {
  return {
    color: `color-mix(in oklab, ${color} 82%, var(--foreground))`,
    backgroundColor: `color-mix(in oklab, ${color} 16%, transparent)`,
  };
}

/** "há 2 dias" */
export function timeAgo(iso: string | null): string | null {
  return iso ? formatDistanceToNowStrict(new Date(iso), { addSuffix: true, locale: ptBR }) : null;
}
