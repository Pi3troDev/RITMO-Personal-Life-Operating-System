import { TRANSACTION_TYPE_LABELS, type Transaction, type TransactionType } from '@ritmo/shared';
import { useState } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { fromDateKey, formatShortDate } from '@/lib/dates';
import { formatCurrency } from '@/lib/format';
import { useAccounts, useFinanceCategories, useTransactions } from './api';
import { Hint, Section, SelectField } from './parts';
import { TransactionDialog } from './transaction-dialog';

const SIGN: Record<TransactionType, string> = { income: '+', expense: '−', transfer: '' };

export function TransactionsTab({ month }: { month: string }) {
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState('');
  const [editing, setEditing] = useState<Transaction>();
  const accounts = useAccounts().data ?? [];
  const categories = useFinanceCategories().data ?? [];
  const list = useTransactions({
    month,
    accountId: accountId || undefined,
    categoryId: categoryId || undefined,
    type: (type || undefined) as TransactionType | undefined,
  });

  const accountName = (id: string | null) => accounts.find((a) => a.id === id)?.name ?? '—';
  const total = (wanted: TransactionType) =>
    (list.data ?? []).reduce((sum, t) => (t.type === wanted ? sum + t.amountCents : sum), 0);

  return (
    <Section title="Lançamentos do mês">
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField
          label="Filtrar por conta"
          value={accountId}
          onChange={setAccountId}
          none="Todas"
          options={accounts.map((a) => ({ value: a.id, label: a.name }))}
        />
        <SelectField
          label="Filtrar por categoria"
          value={categoryId}
          onChange={setCategoryId}
          none="Todas"
          options={categories.map((c) => ({
            value: c.id,
            label: `${c.name} (${c.kind === 'income' ? 'entrada' : 'saída'})`,
          }))}
        />
        <SelectField
          label="Filtrar por tipo"
          value={type}
          onChange={setType}
          none="Todos"
          options={Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </div>

      {list.isPending ? (
        <div className="mt-4">
          <RowsSkeleton rows={3} />
        </div>
      ) : null}
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : null}

      {list.data ? (
        <>
          <p className="mt-4 text-sm text-muted-foreground tabular">
            Entradas {formatCurrency(total('income'))} · Saídas {formatCurrency(total('expense'))}
          </p>
          {list.data.length === 0 ? (
            <div className="mt-3">
              <Hint>Nenhum lançamento encontrado.</Hint>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {list.data.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-sm py-2.5 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={`Editar ${t.description}`}
                    aria-describedby={`tx-${t.id}`}
                    onClick={() => setEditing(t)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.description}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {formatShortDate(fromDateKey(t.date))} ·{' '}
                        {t.type === 'transfer'
                          ? `${accountName(t.accountId)} → ${accountName(t.toAccountId)}`
                          : `${categories.find((c) => c.id === t.categoryId)?.name ?? 'Sem categoria'} · ${accountName(t.accountId)}`}
                      </span>
                    </span>
                    <span id={`tx-${t.id}`} className="shrink-0 text-sm font-medium tabular">
                      {SIGN[t.type]}
                      {formatCurrency(t.amountCents)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
      {editing ? (
        <TransactionDialog transaction={editing} onClose={() => setEditing(undefined)} />
      ) : null}
    </Section>
  );
}
