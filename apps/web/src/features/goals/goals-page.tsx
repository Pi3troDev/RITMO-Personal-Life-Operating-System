import type { Goal, GoalInput, GoalStatus } from '@ritmo/shared';
import { Compass, Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { paletteTone } from '@/components/shared/palette';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useGoals } from './api';
import { GoalCard } from './goal-card';
import { GoalDetail } from './goal-detail';
import { GoalDialog } from './goal-dialog';
import { GoalIcon } from './icons';
import { GOAL_SUGGESTIONS } from './suggestions';

const FILTERS: { value: GoalStatus; label: string }[] = [
  { value: 'active', label: 'Em andamento' },
  { value: 'completed', label: 'Conquistados' },
  { value: 'paused', label: 'Pausados' },
];

/** Sugestões: preenchem o formulário, para a pessoa ajustar antes de criar. */
function Suggestions({ onPick }: { onPick: (draft: GoalInput) => void }) {
  return (
    <section aria-labelledby="suggestions-title" className="surface-hero p-6">
      <Compass className="size-7 text-primary" aria-hidden />
      <h2 id="suggestions-title" className="mt-3 text-lg font-semibold">
        Sugestões
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Toque em uma para preencher. Nada é criado antes de você salvar.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GOAL_SUGGESTIONS.map(({ hint, ...draft }) => (
          <li key={draft.name} style={paletteTone(draft.color)}>
            <button
              type="button"
              onClick={() => onPick(draft)}
              className="tinted flex w-full items-center gap-3 p-4 text-left transition-transform hover:-translate-y-1"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--tone)] text-background">
                <GoalIcon name={draft.icon} className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{draft.name}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GoalsPage() {
  // O que está aberto fica no endereço, então o "voltar" do navegador e do celular também funciona.
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<GoalStatus>('active');
  // `undefined`: fechado. `goal: null`: criando, talvez a partir de uma sugestão.
  const [form, setForm] = useState<{ goal: Goal | null; draft?: GoalInput }>();
  const { data, isPending, isError, error, refetch } = useGoals();

  const goals = (data ?? []).filter((g) => g.status !== 'archived');
  const selected = goals.find((g) => g.id === params.get('objetivo'));
  const filters = FILTERS.filter(
    (f) => f.value === 'active' || goals.some((g) => g.status === f.value),
  );
  const current = filters.some((f) => f.value === filter) ? filter : 'active';
  const visible = goals.filter((g) => g.status === current);
  const open = (goal: Goal) => setParams({ objetivo: goal.id });

  return (
    <>
      <PageHeader
        title={selected?.name ?? 'Objetivos'}
        description="Onde você quer chegar, e o próximo passo para lá."
        actions={
          selected ? null : (
            <Button onClick={() => setForm({ goal: null })}>
              <Plus aria-hidden /> Novo objetivo
            </Button>
          )
        }
      />
      {isPending ? <RowsSkeleton rows={3} /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}

      {selected ? (
        <GoalDetail
          key={selected.id}
          goal={selected}
          onBack={() => setParams({})}
          onEdit={() => setForm({ goal: selected })}
        />
      ) : data ? (
        <div className="space-y-5">
          {filters.length > 1 ? (
            <div role="group" aria-label="Quais objetivos mostrar" className="flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={current === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    'rounded-full border px-4 py-2 text-sm font-medium',
                    current === f.value
                      ? 'border-transparent bg-foreground text-background'
                      : 'hover:bg-muted',
                  )}
                >
                  {f.label}{' '}
                  <span className="tabular opacity-60">
                    {goals.filter((g) => g.status === f.value).length}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
          {visible.length > 0 ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {visible.map((goal) => (
                <GoalCard key={goal.id} goal={goal} onOpen={() => open(goal)} />
              ))}
            </ul>
          ) : (
            <Suggestions onPick={(draft) => setForm({ goal: null, draft })} />
          )}
        </div>
      ) : null}

      {form ? (
        <GoalDialog
          goal={form.goal}
          draft={form.draft}
          onClose={() => setForm(undefined)}
          onSaved={(saved) => !form.goal && open(saved)}
          onDeleted={() => setParams({})}
        />
      ) : null}
    </>
  );
}
