import type { Budget, FinanceCategory, Recurrence } from '@ritmo/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { fromDateKey, formatShortDate, todayKey } from '@/lib/dates';
import { formatCurrency } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import {
  useFinanceCategories,
  useFinanceOverview,
  useLaunchRecurrence,
  useRecurrences,
} from './api';
import { Hint, Section } from './parts';
import { BudgetDialog, CategoryDialog, RecurrenceDialog } from './planning-dialogs';

function Budgets({ month }: { month: string }) {
  const overview = useFinanceOverview(month);
  const categories = useFinanceCategories().data ?? [];
  const [editing, setEditing] = useState<Budget | null | undefined>(undefined);
  const budgets = overview.data?.budgets ?? [];
  const planned = budgets.reduce((sum, b) => sum + b.limitCents, 0);
  const spent = budgets.reduce((sum, b) => sum + b.spentCents, 0);

  return (
    <Section
      title="Planejado x realizado"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> Planejar categoria
        </Button>
      }
    >
      {overview.isError ? <ErrorState error={overview.error} /> : null}
      {overview.isPending ? <RowsSkeleton rows={2} /> : null}
      {overview.data && budgets.length === 0 ? <Hint>Nada planejado para este mês.</Hint> : null}
      {budgets.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground tabular">
            {formatCurrency(spent)} de {formatCurrency(planned)} planejados
          </p>
          <ul className="mt-3 space-y-4">
            {budgets.map((b) => {
              const name = categories.find((c) => c.id === b.categoryId)?.name ?? 'Categoria';
              const over = b.spentCents > b.limitCents;
              return (
                <li key={b.categoryId}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <button
                      type="button"
                      className="truncate rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      aria-label={`Editar planejamento de ${name}`}
                      onClick={() => setEditing(b)}
                    >
                      {name}
                    </button>
                    <span className="shrink-0 tabular">
                      {formatCurrency(b.spentCents)}{' '}
                      <span className="text-muted-foreground">
                        de {formatCurrency(b.limitCents)}
                      </span>
                    </span>
                  </div>
                  <Progress
                    className="mt-1.5"
                    aria-label={`Gasto de ${name}`}
                    value={
                      b.limitCents === 0
                        ? over
                          ? 100
                          : 0
                        : Math.min(100, (b.spentCents / b.limitCents) * 100)
                    }
                  />
                  <p
                    className={`mt-1 text-xs tabular ${over ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {over
                      ? `${formatCurrency(b.spentCents - b.limitCents)} acima do planejado`
                      : `Restam ${formatCurrency(b.limitCents - b.spentCents)}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      {editing !== undefined ? (
        <BudgetDialog
          month={month}
          budget={editing ?? undefined}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </Section>
  );
}

function Fixed({ month }: { month: string }) {
  const list = useRecurrences(month);
  const launch = useLaunchRecurrence();
  const [editing, setEditing] = useState<Recurrence | null | undefined>(undefined);
  const canLaunch = month <= todayKey().slice(0, 7);

  return (
    <Section
      title="Contas fixas"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> Nova conta fixa
        </Button>
      }
    >
      {list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} /> : null}
      {list.isPending ? <RowsSkeleton rows={2} /> : null}
      {list.data?.length === 0 ? (
        <Hint>Cadastre aluguel, assinaturas ou salário para não esquecer.</Hint>
      ) : null}
      <ul className="divide-y divide-border">
        {list.data?.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <button
              type="button"
              className="min-w-0 flex-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Editar conta fixa ${r.description}`}
              onClick={() => setEditing(r)}
            >
              <span className="block truncate text-sm font-medium">{r.description}</span>
              <span className="block text-xs text-muted-foreground tabular">
                {r.type === 'income' ? 'Entrada' : 'Saída'} de {formatCurrency(r.amountCents)} ·{' '}
                {!r.active
                  ? 'pausada'
                  : r.dueDate
                    ? `vence ${formatShortDate(fromDateKey(r.dueDate))}`
                    : `dia ${r.dayOfMonth}`}
              </span>
            </button>
            {r.transactionId ? (
              <span className="text-xs text-muted-foreground">Lançada</span>
            ) : r.dueDate && canLaunch ? (
              <Button
                variant="outline"
                size="sm"
                disabled={launch.isPending}
                aria-label={`Lançar ${r.description}`}
                onClick={() =>
                  launch.mutate(
                    { id: r.id, month },
                    {
                      onSuccess: () => toast.success('Lançamento registrado'),
                      onError: (e) => toast.error(errorMessage(e)),
                    },
                  )
                }
              >
                Lançar
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {editing !== undefined ? (
        <RecurrenceDialog recurrence={editing ?? undefined} onClose={() => setEditing(undefined)} />
      ) : null}
    </Section>
  );
}

function Categories() {
  const categories = useFinanceCategories();
  const [editing, setEditing] = useState<FinanceCategory | null | undefined>(undefined);
  return (
    <Section
      title="Categorias"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> Nova categoria
        </Button>
      }
    >
      {categories.isError ? <ErrorState error={categories.error} /> : null}
      {(
        [
          ['expense', 'Saídas'],
          ['income', 'Entradas'],
        ] as const
      ).map(([kind, label]) => (
        <div key={kind} className="mt-3 first:mt-0">
          <h3 className="text-xs text-muted-foreground">{label}</h3>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {categories.data
              ?.filter((c) => c.kind === kind)
              .map((c) => (
                <li key={c.id}>
                  <Button variant="outline" size="sm" onClick={() => setEditing(c)}>
                    {c.name}
                  </Button>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {editing !== undefined ? (
        <CategoryDialog category={editing ?? undefined} onClose={() => setEditing(undefined)} />
      ) : null}
    </Section>
  );
}

export function PlanningTab({ month }: { month: string }) {
  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Budgets month={month} />
        <Fixed month={month} />
      </div>
      <Categories />
    </div>
  );
}
