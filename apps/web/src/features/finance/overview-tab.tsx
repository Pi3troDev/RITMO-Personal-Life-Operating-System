import { ACCOUNT_KIND_LABELS, type Account, type FinanceOverview } from '@ritmo/shared';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatCurrencyCompact } from '@/lib/format';
import { AccountDialog } from './account-dialogs';
import { useAccounts, useFinanceOverview } from './api';
import { Figure, Hint, Section } from './parts';

const shortMonth = (month: string) =>
  format(parseISO(`${month}-01`), 'MMM', { locale: ptBR }).replace('.', '');

function MonthlyChart({ monthly }: { monthly: FinanceOverview['monthly'] }) {
  const data = monthly.map((m) => ({
    name: shortMonth(m.month),
    Entradas: m.incomeCents,
    Saídas: m.expenseCents,
  }));
  return (
    <Section title="Entradas e saídas nos últimos meses">
      <div className="h-52" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={3}>
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
              formatter={(v) => formatCurrency(Number(v))}
              contentStyle={{
                background: 'var(--popover)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--popover-foreground)',
                fontSize: 12,
              }}
            />
            <Bar dataKey="Entradas" fill="var(--primary)" maxBarSize={24} />
            <Bar dataKey="Saídas" fill="var(--muted-foreground)" maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 flex gap-4 text-xs text-muted-foreground" aria-hidden>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 bg-primary" /> Entradas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 bg-muted-foreground" /> Saídas
        </span>
      </p>
      {/* O mesmo gráfico para quem usa leitor de tela. */}
      <table className="sr-only">
        <caption>Entradas e saídas por mês</caption>
        <thead>
          <tr>
            <th>Mês</th>
            <th>Entradas</th>
            <th>Saídas</th>
          </tr>
        </thead>
        <tbody>
          {monthly.map((m) => (
            <tr key={m.month}>
              <td>{m.month}</td>
              <td>{formatCurrency(m.incomeCents)}</td>
              <td>{formatCurrency(m.expenseCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

function Categories({ overview }: { overview: FinanceOverview }) {
  const biggest = overview.expensesByCategory[0]?.amountCents ?? 0;
  return (
    <Section title="Gastos por categoria">
      {overview.expensesByCategory.length === 0 ? <Hint>Nenhuma saída neste mês.</Hint> : null}
      <ul className="space-y-3">
        {overview.expensesByCategory.map((c) => (
          <li key={c.categoryId ?? 'none'}>
            <div className="flex justify-between gap-3 text-sm">
              <span className="truncate">{c.name}</span>
              <span className="tabular">{formatCurrency(c.amountCents)}</span>
            </div>
            <div className="mt-1 h-1 rounded-full bg-muted" aria-hidden>
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${biggest === 0 ? 0 : (c.amountCents / biggest) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Accounts({ accounts }: { accounts: Account[] }) {
  // `null` = conta nova; `undefined` = nada aberto.
  const [editing, setEditing] = useState<Account | null | undefined>(undefined);
  return (
    <Section
      title="Contas"
      action={
        <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> Nova conta
        </Button>
      }
    >
      {accounts.length === 0 ? (
        <Hint>Crie sua primeira conta para registrar entradas e saídas.</Hint>
      ) : null}
      <ul className="divide-y divide-border">
        {accounts.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 rounded-sm py-2.5 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Editar conta ${a.name}`}
              aria-describedby={`balance-${a.id}`}
              onClick={() => setEditing(a)}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{a.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {ACCOUNT_KIND_LABELS[a.kind]}
                  {a.archived ? ' · arquivada' : ''}
                </span>
              </span>
              <span id={`balance-${a.id}`} className="shrink-0 font-medium tabular">
                {formatCurrency(a.currentValueCents)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {editing !== undefined ? (
        <AccountDialog account={editing ?? undefined} onClose={() => setEditing(undefined)} />
      ) : null}
    </Section>
  );
}

export function OverviewTab({ month }: { month: string }) {
  const overview = useFinanceOverview(month);
  const accounts = useAccounts();

  if (overview.isError) {
    return <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />;
  }
  if (!overview.data || !accounts.data) return <RowsSkeleton rows={4} />;
  const data = overview.data;

  return (
    <div className="space-y-5">
      <section aria-label="Saldos de hoje" className="surface p-5">
        <Figure large label="Saldo total" value={formatCurrency(data.totalCents)} />
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
          <Figure label="Disponível" value={formatCurrency(data.availableCents)} />
          <Figure label="Reservado" value={formatCurrency(data.reservedCents)} />
          <Figure label="Investido" value={formatCurrency(data.investedCents)} />
        </div>
      </section>
      <section
        aria-label="Resumo do mês"
        className="surface grid grid-cols-2 gap-4 p-5 lg:grid-cols-4"
      >
        <Figure label="Entradas do mês" value={formatCurrency(data.incomeCents)} />
        <Figure label="Saídas do mês" value={formatCurrency(data.expenseCents)} />
        <Figure
          label="Resultado do mês"
          value={formatCurrency(data.incomeCents - data.expenseCents)}
        />
        <Figure label="Saldo no início do mês" value={formatCurrency(data.openingBalanceCents)} />
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <Accounts accounts={accounts.data} />
        <Categories overview={data} />
      </div>
      <MonthlyChart monthly={data.monthly} />
    </div>
  );
}
