import {
  centsToInput,
  financeGoalInputSchema,
  parseMoneyToCents,
  type FinanceGoal,
} from '@ritmo/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { fromDateKey, formatShortDate } from '@/lib/dates';
import { formatCurrency } from '@/lib/format';
import { useAccounts, useDeleteFinance, useFinanceGoals, useSaveGoal } from './api';
import {
  DeleteButton,
  FormDialog,
  Hint,
  Section,
  SelectField,
  TextField,
} from './parts';
import { useFormSubmit } from './use-form-submit';

function GoalDialog({ goal, onClose }: { goal?: FinanceGoal; onClose: () => void }) {
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(goal ? centsToInput(goal.targetCents) : '');
  const [date, setDate] = useState(goal?.targetDate ?? '');
  const [accountId, setAccountId] = useState(goal?.accountId ?? '');
  const [saved, setSaved] = useState(
    goal && !goal.accountId ? centsToInput(goal.savedCents) : '',
  );
  const accounts = useAccounts().data ?? [];
  const save = useSaveGoal();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);

  function submit() {
    const targetCents = parseMoneyToCents(target);
    if (targetCents === null) return form.setError('Informe quanto quer guardar');
    const savedCents = accountId || saved.trim() === '' ? 0 : parseMoneyToCents(saved);
    if (savedCents === null) return form.setError('Informe um valor guardado válido');
    form.submit(
      financeGoalInputSchema,
      { name, targetCents, targetDate: date || null, accountId: accountId || null, savedCents },
      save,
      (input) => ({ id: goal?.id, input }),
    );
  }

  return (
    <FormDialog
      title={goal ? 'Editar meta' : 'Nova meta'}
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        goal ? <DeleteButton onConfirm={() => form.send(remove, `goals/${goal.id}`)} /> : null
      }
    >
      <TextField label="Nome" autoFocus maxLength={80} value={name} onChange={setName} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="Quanto guardar (R$)"
          inputMode="decimal"
          value={target}
          onChange={setTarget}
        />
        <TextField label="Até quando (opcional)" type="date" value={date} onChange={setDate} />
      </div>
      <SelectField
        label="Acompanhar pelo saldo de"
        value={accountId}
        onChange={setAccountId}
        none="Informar à mão"
        options={accounts
          .filter((a) => a.isReserved && (!a.archived || a.id === goal?.accountId))
          .map((a) => ({ value: a.id, label: a.name }))}
      />
      {accountId ? null : (
        <TextField
          label="Já guardado (R$)"
          inputMode="decimal"
          placeholder="0,00"
          value={saved}
          onChange={setSaved}
        />
      )}
    </FormDialog>
  );
}

export function GoalsTab() {
  const goals = useFinanceGoals();
  const [editing, setEditing] = useState<FinanceGoal | null | undefined>(undefined);
  return (
    <Section
      title="Metas financeiras"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> Nova meta
        </Button>
      }
    >
      {goals.isError ? (
        <ErrorState error={goals.error} onRetry={() => void goals.refetch()} />
      ) : null}
      {goals.isPending ? <RowsSkeleton rows={2} /> : null}
      {goals.data?.length === 0 ? <Hint>Defina quanto quer guardar e até quando.</Hint> : null}
      <ul className="divide-y divide-border">
        {goals.data?.map((g) => (
          <li key={g.id} aria-label={g.name} className="space-y-1.5 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-sm font-medium">{g.name}</span>
              <span className="shrink-0 text-base font-semibold tabular">{g.progress}%</span>
            </div>
            <Progress value={g.progress} aria-label={`Progresso de ${g.name}`} />
            <p className="text-xs text-muted-foreground tabular">
              {formatCurrency(g.savedCents)} de {formatCurrency(g.targetCents)}
              {g.targetDate ? ` · até ${formatShortDate(fromDateKey(g.targetDate))}` : ''}
            </p>
            <p className="text-xs text-muted-foreground tabular">
              {g.remainingCents === 0
                ? 'Meta alcançada'
                : g.monthlyNeededCents !== null
                  ? `Faltam ${formatCurrency(g.remainingCents)}: ${formatCurrency(g.monthlyNeededCents)} por mês`
                  : `Faltam ${formatCurrency(g.remainingCents)}${g.targetDate ? ' · prazo vencido' : ''}`}
            </p>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Editar meta ${g.name}`}
              onClick={() => setEditing(g)}
            >
              Editar
            </Button>
          </li>
        ))}
      </ul>
      {editing !== undefined ? (
        <GoalDialog goal={editing ?? undefined} onClose={() => setEditing(undefined)} />
      ) : null}
    </Section>
  );
}
