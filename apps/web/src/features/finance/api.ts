import {
  accountSchema,
  financeCategorySchema,
  financeGoalSchema,
  financeOverviewSchema,
  recurrenceSchema,
  transactionSchema,
  type AccountInput,
  type BudgetInput,
  type FinanceCategoryInput,
  type FinanceGoalInput,
  type RecurrenceInput,
  type TransactionFilters,
  type TransactionInput,
} from '@ritmo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '@/lib/http';

export function useFinanceOverview(month: string) {
  return useQuery({
    queryKey: ['finance', 'overview', month],
    queryFn: () => api.get('/finance/overview', { query: { month }, schema: financeOverviewSchema }),
  });
}

export function useAccounts() {
  return useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: () => api.get('/finance/accounts', { schema: z.array(accountSchema) }),
  });
}

export function useFinanceCategories() {
  return useQuery({
    queryKey: ['finance', 'categories'],
    queryFn: () => api.get('/finance/categories', { schema: z.array(financeCategorySchema) }),
  });
}

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: ['finance', 'transactions', filters],
    queryFn: () =>
      api.get('/finance/transactions', {
        query: { ...filters },
        schema: z.array(transactionSchema),
      }),
  });
}

export function useRecurrences(month: string) {
  return useQuery({
    queryKey: ['finance', 'recurrences', month],
    queryFn: () =>
      api.get('/finance/recurrences', { query: { month }, schema: z.array(recurrenceSchema) }),
  });
}

export function useFinanceGoals() {
  return useQuery({
    queryKey: ['finance', 'goals'],
    queryFn: () => api.get('/finance/goals', { schema: z.array(financeGoalSchema) }),
  });
}

/**
 * Qualquer mudança mexe em saldos e totais: recarrega tudo de finanças (e os Objetivos, que no modo
 * demonstração leem o saldo de uma reserva).
 */
function useFinanceMutation<Input>(mutationFn: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
      return queryClient.invalidateQueries({ queryKey: ['finance'] });
    },
  });
}

/** Cria (sem `id`) ou edita. */
function save<Input>(resource: string) {
  return ({ id, input }: { id?: string; input: Input }) =>
    id ? api.put(`${resource}/${id}`, input) : api.post(resource, input);
}

export const useSaveAccount = () => useFinanceMutation(save<AccountInput>('/finance/accounts'));
export const useSaveTransaction = () =>
  useFinanceMutation(save<TransactionInput>('/finance/transactions'));
export const useSaveCategory = () =>
  useFinanceMutation(save<FinanceCategoryInput | { name: string }>('/finance/categories'));
export const useSaveRecurrence = () =>
  useFinanceMutation(save<RecurrenceInput>('/finance/recurrences'));
export const useSaveGoal = () => useFinanceMutation(save<FinanceGoalInput>('/finance/goals'));

/** `path` é o recurso a apagar, por exemplo `accounts/123`. */
export const useDeleteFinance = () =>
  useFinanceMutation((path: string) => api.delete(`/finance/${path}`));

export const useInformValue = () =>
  useFinanceMutation(({ id, currentValueCents }: { id: string; currentValueCents: number }) =>
    api.put(`/finance/accounts/${id}/value`, { currentValueCents }),
  );

export const useSaveBudget = () =>
  useFinanceMutation((input: BudgetInput) => api.put('/finance/budgets', input));

export const useLaunchRecurrence = () =>
  useFinanceMutation(({ id, month }: { id: string; month: string }) =>
    api.post(`/finance/recurrences/${id}/launch`, { month }),
  );
