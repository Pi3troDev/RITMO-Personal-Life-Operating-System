import type { Shortcut } from '@ritmo/shared';
import { CalendarDays, FolderKanban, ListPlus, ListTodo, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { useShortcutLogo, useShortcuts } from './api';
import { hostOf, paletteTone } from '@/components/shared/palette';
import { ShortcutDialog } from './shortcut-dialog';
import { ShortcutFace, TILE } from './shortcut-face';

const PILL =
  'flex h-9 items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--tone)_30%,transparent)] bg-[color-mix(in_oklab,var(--tone)_10%,transparent)] pl-3 pr-4 text-sm font-medium transition-colors hover:bg-[color-mix(in_oklab,var(--tone)_20%,transparent)]';

const SYSTEM_LINKS = [
  { to: '/tarefas', label: 'Tarefas', icon: ListTodo, color: 'violet' },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays, color: 'sky' },
  { to: '/projetos', label: 'Projetos', icon: FolderKanban, color: 'coral' },
] as const;

function Tile({ shortcut, onEdit }: { shortcut: Shortcut; onEdit: () => void }) {
  const logo = useShortcutLogo(shortcut.id, shortcut.logoUpdatedAt);
  return (
    <li className="group relative" style={paletteTone(shortcut.color)}>
      <a
        // Só endereços web viram link; o servidor já recusa o resto.
        href={/^https?:\/\//i.test(shortcut.url) ? shortcut.url : undefined}
        target="_blank"
        rel="noopener noreferrer"
        title={shortcut.url}
        className={cn(TILE, 'transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_28px_-16px_var(--tone)]')}
      >
        <ShortcutFace title={shortcut.title} host={hostOf(shortcut.url)} logo={logo.data} />
      </a>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar atalho ${shortcut.title}`}
        className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-card/80 text-muted-foreground backdrop-blur transition-opacity hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Pencil className="size-3.5" aria-hidden />
      </button>
    </li>
  );
}

export function Shortcuts({ onNewTask }: { onNewTask: () => void }) {
  const { data: shortcuts } = useShortcuts();
  // undefined = fechado; null = criando; um atalho = editando.
  const [editing, setEditing] = useState<Shortcut | null | undefined>(undefined);

  return (
    <section aria-labelledby="shortcuts-title" className="surface space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="shortcuts-title" className="text-sm font-semibold">
          Atalhos
        </h2>
        <ul className="flex flex-wrap gap-2">
          <li>
            <button type="button" onClick={onNewTask} className={PILL} style={paletteTone('jade')}>
              <ListPlus className="size-4 text-[var(--tone)]" aria-hidden />
              Nova tarefa
            </button>
          </li>
          {SYSTEM_LINKS.map(({ to, label, icon: Icon, color }) => (
            <li key={to}>
              <Link to={to} className={PILL} style={paletteTone(color)}>
                <Icon className="size-4 text-[var(--tone)]" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2.5">
        {(shortcuts ?? []).map((shortcut) => (
          <Tile key={shortcut.id} shortcut={shortcut} onEdit={() => setEditing(shortcut)} />
        ))}
        <li>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary-soft hover:text-foreground"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-muted">
              <Plus className="size-4" aria-hidden />
            </span>
            Meu link
          </button>
        </li>
      </ul>

      {editing !== undefined ? <ShortcutDialog shortcut={editing} onClose={() => setEditing(undefined)} /> : null}
    </section>
  );
}
