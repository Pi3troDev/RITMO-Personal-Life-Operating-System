import { addMonths, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatMonth, toMonthKey } from '@/lib/dates';
import { AccountDialog } from './account-dialogs';
import { useAccounts } from './api';
import { GoalsTab } from './goals-tab';
import { InvestmentsTab } from './investments-tab';
import { OverviewTab } from './overview-tab';
import { PlanningTab } from './planning-tab';
import { TransactionDialog } from './transaction-dialog';
import { TransactionsTab } from './transactions-tab';

const TABS = [
  ['overview', 'Visão geral'],
  ['transactions', 'Lançamentos'],
  ['planning', 'Planejamento'],
  ['investments', 'Investimentos'],
  ['goals', 'Metas'],
] as const;

export function FinancePage() {
  const [tab, setTab] = useState<string>('overview');
  const [month, setMonth] = useState(() => toMonthKey(new Date()));
  const [creating, setCreating] = useState(false);
  const accounts = useAccounts();
  const monthDate = parseISO(`${month}-01`);
  const current = toMonthKey(new Date());
  // Planejar o mês que vem faz sentido; lançar ou ver o futuro, não.
  const last = tab === 'planning' ? toMonthKey(addMonths(new Date(), 12)) : current;
  const shown = month > last ? last : month;
  const monthly = tab === 'overview' || tab === 'transactions' || tab === 'planning';
  const noAccounts = accounts.data?.length === 0;

  return (
    <>
      <PageHeader
        title="Finanças"
        description="O que entra, o que sai e quanto você tem. Tudo informado por você."
        actions={
          <Button onClick={() => setCreating(true)} disabled={!accounts.data}>
            <Plus aria-hidden /> {noAccounts ? 'Criar conta' : 'Novo lançamento'}
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <div className="-mx-1 overflow-x-auto px-1 py-1">
          <TabsList aria-label="Seções das finanças">
            {TABS.map(([value, label]) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {monthly ? (
          <div className="my-2 flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mês anterior"
              onClick={() => setMonth(toMonthKey(addMonths(parseISO(`${shown}-01`), -1)))}
            >
              <ChevronLeft />
            </Button>
            <span
              aria-live="polite"
              className="inline-block min-w-40 text-center text-sm font-medium first-letter:uppercase"
            >
              {formatMonth(shown === month ? monthDate : parseISO(`${shown}-01`))}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próximo mês"
              disabled={shown >= last}
              onClick={() => setMonth(toMonthKey(addMonths(parseISO(`${shown}-01`), 1)))}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}

        <TabsContent value="overview">
          <OverviewTab month={shown} />
        </TabsContent>
        <TabsContent value="transactions">
          <TransactionsTab month={shown} />
        </TabsContent>
        <TabsContent value="planning">
          <PlanningTab month={shown} />
        </TabsContent>
        <TabsContent value="investments">
          <InvestmentsTab />
        </TabsContent>
        <TabsContent value="goals">
          <GoalsTab />
        </TabsContent>
      </Tabs>

      {creating && noAccounts ? <AccountDialog onClose={() => setCreating(false)} /> : null}
      {creating && !noAccounts ? <TransactionDialog onClose={() => setCreating(false)} /> : null}
    </>
  );
}
