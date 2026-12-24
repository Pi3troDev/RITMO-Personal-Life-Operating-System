import {
  budgetInputSchema,
  centsToInput,
  financeCategoryInputSchema,
  financeCategoryRenameSchema,
  parseMoneyToCents,
  recurrenceInputSchema,
  type Budget,
  type CategoryKind,
  type FinanceCategory,
  type Recurrence,
} from '@ritmo/shared';
import { useState } from 'react';
import {
  useAccounts,
  useDeleteFinance,
  useFinanceCategories,
  useSaveBudget,
  useSaveCategory,
  useSaveRecurrence,
} from './api';
import { DeleteButton, FormDialog, SelectField, TextField } from './parts';
import { useFormSubmit } from './use-form-submit';

export function BudgetDialog({
  month,
  budget,
  onClose,
}: {
  month: string;
  budget?: Budget;
  onClose: () => void;
}) {
  const [categoryId, setCategoryId] = useState(budget?.categoryId ?? '');
  const [limit, setLimit] = useState(budget ? centsToInput(budget.limitCents) : '');
  const categories = useFinanceCategories().data ?? [];
  const save = useSaveBudget();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);

  function submit() {
    const limitCents = parseMoneyToCents(limit);
    if (limitCents === null) return form.setError('Informe um valor válido');
    form.submit(budgetInputSchema, { categoryId, month, limitCents }, save, (input) => input);
  }

  return (
    <FormDialog
      title="Planejar categoria"
      description="Quanto você pretende gastar nela neste mês."
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        budget ? (
          <DeleteButton
            onConfirm={() => form.send(remove, `budgets/${budget.categoryId}?month=${month}`)}
          />
        ) : null
      }
    >
      <SelectField
        label="Categoria"
        value={categoryId}
        onChange={setCategoryId}
        options={categories
          .filter((c) => c.kind === 'expense')
          .map((c) => ({ value: c.id, label: c.name }))}
      />
      <TextField
        label="Planejado (R$)"
        inputMode="decimal"
        placeholder="500,00"
        value={limit}
        onChange={setLimit}
      />
    </FormDialog>
  );
}

export function RecurrenceDialog({
  recurrence,
  onClose,
}: {
  recurrence?: Recurrence;
  onClose: () => void;
}) {
  const [type, setType] = useState<CategoryKind>(recurrence?.type ?? 'expense');
  const [description, setDescription] = useState(recurrence?.description ?? '');
  const [amount, setAmount] = useState(recurrence ? centsToInput(recurrence.amountCents) : '');
  const [day, setDay] = useState(String(recurrence?.dayOfMonth ?? ''));
  const [accountId, setAccountId] = useState(recurrence?.accountId ?? '');
  const [categoryId, setCategoryId] = useState(recurrence?.categoryId ?? '');
  const [active, setActive] = useState(recurrence?.active ?? true);
  const accounts = useAccounts().data ?? [];
  const categories = useFinanceCategories().data ?? [];
  const save = useSaveRecurrence();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);
  const account = accountId || accounts.find((a) => !a.isReserved && !a.archived)?.id || '';

  function submit() {
    const amountCents = parseMoneyToCents(amount);
    if (amountCents === null) return form.setError('Informe um valor válido');
    form.submit(
      recurrenceInputSchema,
      {
        type,
        description,
        amountCents,
        dayOfMonth: Number(day),
        accountId: account,
        categoryId: categoryId || null,
        active,
      },
      save,
      (input) => ({ id: recurrence?.id, input }),
    );
  }

  return (
    <FormDialog
      title={recurrence ? 'Editar conta fixa' : 'Nova conta fixa'}
      description="Nada é lançado sozinho: você confirma quando pagar ou receber."
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        recurrence ? (
          <DeleteButton onConfirm={() => form.send(remove, `recurrences/${recurrence.id}`)} />
        ) : null
      }
    >
      <SelectField
        label="Tipo"
        value={type}
        onChange={(v) => {
          setType(v as CategoryKind);
          setCategoryId('');
        }}
        options={[
          { value: 'expense', label: 'Saída' },
          { value: 'income', label: 'Entrada' },
        ]}
      />
      <TextField label="Descrição" maxLength={120} value={description} onChange={setDescription} />
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Valor (R$)" inputMode="decimal" value={amount} onChange={setAmount} />
        <TextField label="Dia do vencimento" inputMode="numeric" value={day} onChange={setDay} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label="Conta"
          value={account}
          onChange={setAccountId}
          options={accounts
            .filter((a) => !a.archived || a.id === recurrence?.accountId)
            .map((a) => ({ value: a.id, label: a.name }))}
        />
        <SelectField
          label="Categoria"
          value={categoryId}
          onChange={setCategoryId}
          none="Sem categoria"
          options={categories
            .filter((c) => c.kind === type)
            .map((c) => ({ value: c.id, label: c.name }))}
        />
      </div>
      {recurrence ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Ativa
        </label>
      ) : null}
    </FormDialog>
  );
}

export function CategoryDialog({
  category,
  onClose,
}: {
  category?: FinanceCategory;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [kind, setKind] = useState<CategoryKind>('expense');
  const save = useSaveCategory();
  const remove = useDeleteFinance();
  const form = useFormSubmit(onClose);

  function submit() {
    form.submit(
      category ? financeCategoryRenameSchema : financeCategoryInputSchema,
      category ? { name } : { name, kind },
      save,
      (input) => ({ id: category?.id, input }),
    );
  }

  return (
    <FormDialog
      title={category ? 'Editar categoria' : 'Nova categoria'}
      description={
        category ? 'Ao excluir, os lançamentos dela ficam sem categoria.' : undefined
      }
      pending={save.isPending}
      error={form.error}
      onSubmit={submit}
      onClose={onClose}
      secondary={
        category ? (
          <DeleteButton onConfirm={() => form.send(remove, `categories/${category.id}`)} />
        ) : null
      }
    >
      <TextField label="Nome" autoFocus maxLength={60} value={name} onChange={setName} />
      {category ? null : (
        <SelectField
          label="Usada em"
          value={kind}
          onChange={(v) => setKind(v as CategoryKind)}
          options={[
            { value: 'expense', label: 'Saídas' },
            { value: 'income', label: 'Entradas' },
          ]}
        />
      )}
    </FormDialog>
  );
}
