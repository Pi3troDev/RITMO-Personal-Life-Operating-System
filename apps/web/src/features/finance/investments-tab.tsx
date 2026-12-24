import type { Account } from '@ritmo/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { fromDateKey, formatShortDate } from '@/lib/dates';
import { formatCurrency } from '@/lib/format';
import { AccountDialog, ValueDialog } from './account-dialogs';
import { useAccounts } from './api';
import { Figure, Hint, Section } from './parts';
import { TransactionDialog, type TransactionPreset } from './transaction-dialog';

const difference = (cents: number) => `${cents > 0 ? '+' : ''}${formatCurrency(cents)}`;

export function InvestmentsTab() {
  const accounts = useAccounts();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Account>();
  const [valuing, setValuing] = useState<Account>();
  const [moving, setMoving] = useState<TransactionPreset>();

  if (accounts.isError) {
    return <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />;
  }
  if (!accounts.data) return <RowsSkeleton rows={3} />;

  const investments = accounts.data.filter((a) => a.kind === 'investment');
  const applied = investments.reduce((sum, a) => sum + a.balanceCents, 0);
  const current = investments.reduce((sum, a) => sum + a.currentValueCents, 0);
  const source = accounts.data.find((a) => !a.isReserved && !a.archived)?.id;

  return (
    <div className="space-y-5">
      <section
        aria-label="Total investido"
        className="surface grid grid-cols-1 gap-4 p-5 sm:grid-cols-3"
      >
        <Figure label="Valor atual" value={formatCurrency(current)} />
        <Figure label="Aplicado (aportes − resgates)" value={formatCurrency(applied)} />
        <Figure label="Diferença" value={difference(current - applied)} />
      </section>
      <Section
        title="Investimentos"
        action={
          <Button variant="outline" size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden /> Novo investimento
          </Button>
        }
      >
        <Hint>
          Valores informados por você. O RITMO não consulta cotações nem recomenda investimentos.
        </Hint>
        <ul className="mt-3 divide-y divide-border">
          {investments.map((a) => (
            <li key={a.id} aria-label={a.name} className="space-y-2 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium">{a.name}</span>
                <span className="shrink-0 text-base font-semibold tabular">
                  {formatCurrency(a.currentValueCents)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground tabular">
                Aplicado {formatCurrency(a.balanceCents)} · Diferença{' '}
                {difference(a.currentValueCents - a.balanceCents)}
                {a.valuedOn
                  ? ` · informado em ${formatShortDate(fromDateKey(a.valuedOn))}`
                  : ' · valor ainda não informado'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setValuing(a)}>
                  Atualizar valor
                </Button>
                {a.archived ? null : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setMoving({
                          type: 'transfer',
                          description: `Aporte em ${a.name}`.slice(0, 120),
                          accountId: source,
                          toAccountId: a.id,
                        })
                      }
                    >
                      Aportar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setMoving({
                          type: 'transfer',
                          description: `Resgate de ${a.name}`.slice(0, 120),
                          accountId: a.id,
                          toAccountId: source,
                        })
                      }
                    >
                      Resgatar
                    </Button>
                  </>
                )}
                <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>
                  Editar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      {creating ? (
        <AccountDialog initialKind="investment" onClose={() => setCreating(false)} />
      ) : null}
      {editing ? <AccountDialog account={editing} onClose={() => setEditing(undefined)} /> : null}
      {valuing ? <ValueDialog account={valuing} onClose={() => setValuing(undefined)} /> : null}
      {moving ? <TransactionDialog preset={moving} onClose={() => setMoving(undefined)} /> : null}
    </div>
  );
}
