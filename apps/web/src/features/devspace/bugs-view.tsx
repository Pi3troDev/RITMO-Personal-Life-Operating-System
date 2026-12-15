import { Bug, CircleCheck, Plus, Search, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatShortDate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useBugs } from './api';
import { BugDetail } from './bug-detail';
import { BugDialog } from './bug-dialog';
import { Chips } from './chips';
import { bugTags, filterBugs } from './summary';

export function BugsView() {
  const bugs = useBugs();
  // O bug aberto fica no endereço, então o "voltar" do navegador e do celular também funciona.
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  // `undefined`: fechado. `null`: criando. Texto: editando o bug com esse id.
  const [editing, setEditing] = useState<string | null>();

  if (bugs.isError) return <ErrorState error={bugs.error} onRetry={() => void bugs.refetch()} />;
  if (!bugs.data) return <RowsSkeleton rows={4} />;

  const open = (id: string | null) => setParams(id ? { aba: 'bugs', bug: id } : { aba: 'bugs' });
  const selected = bugs.data.find((b) => b.id === params.get('bug'));
  const tags = bugTags(bugs.data);
  // Uma etiqueta que sumiu (bug editado ou apagado) não pode esconder a lista.
  const activeTag = tag && tags.includes(tag) ? tag : null;
  const visible = filterBugs(bugs.data, query, activeTag);
  const create = (
    <Button onClick={() => setEditing(null)}>
      <Plus aria-hidden /> Registrar bug
    </Button>
  );

  return (
    <>
      {selected ? (
        <BugDetail
          key={selected.id}
          bug={selected}
          onBack={() => open(null)}
          onEdit={() => setEditing(selected.id)}
        />
      ) : bugs.data.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="Seu diário de bugs está vazio"
          description="Anote o problema, a causa e a solução. Da próxima vez, você acha a resposta aqui."
          action={create}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-1 basis-60">
              <span className="sr-only">Buscar nos bugs</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                className="pl-8"
                placeholder="Buscar por erro, etiqueta, código…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {create}
          </div>
          {tags.length > 0 ? (
            <div role="group" aria-label="Filtrar por etiqueta" className="flex flex-wrap gap-2">
              {tags.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={activeTag === name}
                  onClick={() => setTag(activeTag === name ? null : name)}
                  className={cn(
                    'min-h-10 rounded-full border px-4 text-sm font-medium',
                    activeTag === name
                      ? 'border-transparent bg-foreground text-background'
                      : 'hover:bg-muted',
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : null}
          <p role="status" className="sr-only">
            {visible.length === 1 ? '1 bug encontrado' : `${visible.length} bugs encontrados`}
          </p>
          {visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nada encontrado"
              description="Tente outra palavra ou tire o filtro."
            />
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {visible.map((bug) => (
                <li key={bug.id}>
                  <button
                    type="button"
                    aria-label={`Abrir ${bug.title}`}
                    onClick={() => open(bug.id)}
                    className="surface flex h-full w-full flex-col gap-2 p-4 text-left transition-transform hover:-translate-y-0.5"
                  >
                    <span className="flex items-start gap-2">
                      {bug.solvedOn ? (
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      ) : (
                        <Bug className="mt-0.5 size-4 shrink-0 text-coral" aria-hidden />
                      )}
                      <span className="min-w-0 font-semibold break-words">{bug.title}</span>
                    </span>
                    <span className="line-clamp-2 text-sm break-words text-muted-foreground">
                      {bug.problem}
                    </span>
                    <Chips label="Etiquetas" items={bug.tags} />
                    <span className="mt-auto text-xs text-muted-foreground">
                      {bug.solvedOn ? 'Resolvido' : 'Em aberto'} · anotado em{' '}
                      {formatShortDate(new Date(bug.createdAt))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {editing !== undefined ? (
        <BugDialog
          bug={bugs.data.find((b) => b.id === editing) ?? null}
          onClose={() => setEditing(undefined)}
          onSaved={(saved) => !editing && open(saved.id)}
          onDeleted={() => open(null)}
        />
      ) : null}
    </>
  );
}
