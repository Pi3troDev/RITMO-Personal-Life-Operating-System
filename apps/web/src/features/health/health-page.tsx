import type { UseQueryResult } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useHistory, usePlan, useToday } from './api';
import { GoalsDialog } from './dialogs';
import { HistoryView } from './history-view';
import { PlanView } from './plan-view';
import { TodayView } from './today-view';

const HISTORY_DAYS = 30;

/** Carregando, erro com "tentar de novo" ou o conteúdo. */
function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <RowsSkeleton />;
  if (query.data === undefined) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  return children(query.data);
}

// Cada aba busca os próprios dados, só quando é aberta.
function History() {
  const history = useHistory(HISTORY_DAYS);
  return <Loaded query={history}>{(data) => <HistoryView history={data} />}</Loaded>;
}

function Plan() {
  const plan = usePlan();
  return <Loaded query={plan}>{(data) => <PlanView plan={data} />}</Loaded>;
}

export function HealthPage() {
  const today = useToday();
  const [editingGoals, setEditingGoals] = useState(false);

  return (
    <>
      <PageHeader
        title="Saúde"
        description="Treinos, água, sono e refeições."
        actions={
          today.data ? (
            <Button variant="outline" className="max-lg:h-11" onClick={() => setEditingGoals(true)}>
              Metas
            </Button>
          ) : null
        }
      />
      <Tabs defaultValue="today" className="gap-4">
        <TabsList className="group-data-horizontal/tabs:h-11 max-sm:w-full">
          <TabsTrigger value="today" className="px-4">
            Hoje
          </TabsTrigger>
          <TabsTrigger value="history" className="px-4">
            Histórico
          </TabsTrigger>
          <TabsTrigger value="plan" className="px-4">
            Plano
          </TabsTrigger>
        </TabsList>
        <TabsContent value="today">
          <Loaded query={today}>{(data) => <TodayView today={data} />}</Loaded>
        </TabsContent>
        <TabsContent value="history">
          <History />
        </TabsContent>
        <TabsContent value="plan">
          <Plan />
        </TabsContent>
      </Tabs>
      {editingGoals && today.data ? (
        <GoalsDialog goals={today.data.goals} onClose={() => setEditingGoals(false)} />
      ) : null}
    </>
  );
}
