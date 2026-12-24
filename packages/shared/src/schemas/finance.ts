import { z } from 'zod';
import { centsSchema, dateSchema, dateTimeSchema, idSchema, monthSchema } from './common';

/** Limites do módulo. A API aplica os mesmos (ver `finance/` no backend). */
export const FINANCE_LIMITS = {
  /** Teto de um valor informado: R$ 1 bilhão. */
  maxCents: 100_000_000_000,
  accountName: 60,
  categoryName: 60,
  description: 120,
  note: 500,
  goalName: 80,
} as const;

/**
 * "1.234,56" → 123456. Só faz contas com inteiros: os centavos nunca passam por número quebrado.
 * Devolve nulo quando o texto não é um valor (ou passa do teto).
 */
export function parseMoneyToCents(text: string): number | null {
  const clean = text.replace(/R\$|\s/g, '');
  // Formato brasileiro (ponto nos milhares, vírgula nos centavos) ou só um ponto decimal.
  const match =
    /^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(clean) ??
    /^(-?)(\d+)\.(\d{1,2})$/.exec(clean);
  if (!match) return null;
  const [, sign, whole = '', fraction = ''] = match;
  const cents = Number(whole.replaceAll('.', '')) * 100 + Number(fraction.padEnd(2, '0'));
  if (cents > FINANCE_LIMITS.maxCents) return null;
  return sign && cents !== 0 ? -cents : cents;
}

/** 123456 → "1234,56", para preencher um campo de valor. */
export function centsToInput(cents: number): string {
  const digits = String(Math.abs(cents)).padStart(3, '0');
  return `${cents < 0 ? '-' : ''}${digits.slice(0, -2)},${digits.slice(-2)}`;
}

const positiveCents = centsSchema
  .positive('Informe um valor maior que zero')
  .max(FINANCE_LIMITS.maxCents, 'Valor alto demais');
const nonNegativeCents = centsSchema.nonnegative().max(FINANCE_LIMITS.maxCents, 'Valor alto demais');
const requiredId = (message: string) => z.string().min(1, message);

// ---- contas ----------------------------------------------------------------------------------

export const accountKindSchema = z.enum(['checking', 'cash', 'reserve', 'investment']);
export type AccountKind = z.infer<typeof accountKindSchema>;

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  checking: 'Conta corrente',
  cash: 'Dinheiro',
  reserve: 'Reserva',
  investment: 'Investimento',
};

export const accountSchema = z.object({
  id: idSchema,
  name: z.string(),
  kind: accountKindSchema,
  /** Reserva e investimento ficam fora do disponível para gastar. */
  isReserved: z.boolean(),
  initialBalanceCents: centsSchema,
  /** Calculado: saldo inicial mais os lançamentos (em investimento, o aplicado). */
  balanceCents: centsSchema,
  /** Em investimento, o valor atual informado (mais aportes e resgates depois dele). */
  currentValueCents: centsSchema,
  valuedOn: dateSchema.nullable(),
  archived: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

export const accountInputSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à conta').max(FINANCE_LIMITS.accountName),
  kind: accountKindSchema,
  initialBalanceCents: centsSchema
    .min(-FINANCE_LIMITS.maxCents)
    .max(FINANCE_LIMITS.maxCents)
    .optional(),
  archived: z.boolean().optional(),
});
export type AccountInput = z.infer<typeof accountInputSchema>;

export const accountValueInputSchema = z.object({ currentValueCents: nonNegativeCents });

// ---- categorias ------------------------------------------------------------------------------

export const categoryKindSchema = z.enum(['income', 'expense']);
export type CategoryKind = z.infer<typeof categoryKindSchema>;

export const financeCategorySchema = z.object({
  id: idSchema,
  name: z.string(),
  kind: categoryKindSchema,
});
export type FinanceCategory = z.infer<typeof financeCategorySchema>;

const categoryName = z
  .string()
  .trim()
  .min(1, 'Dê um nome à categoria')
  .max(FINANCE_LIMITS.categoryName);
export const financeCategoryInputSchema = z.object({ name: categoryName, kind: categoryKindSchema });
export type FinanceCategoryInput = z.infer<typeof financeCategoryInputSchema>;
export const financeCategoryRenameSchema = z.object({ name: categoryName });

// ---- lançamentos -----------------------------------------------------------------------------

/** `transfer` move dinheiro entre contas próprias: nunca é entrada nem saída. */
export const transactionTypeSchema = z.enum(['income', 'expense', 'transfer']);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  expense: 'Saída',
  income: 'Entrada',
  transfer: 'Transferência',
};

export const transactionSchema = z.object({
  id: idSchema,
  type: transactionTypeSchema,
  description: z.string(),
  /** Sempre positivo; o tipo diz o sentido. */
  amountCents: centsSchema.positive(),
  date: dateSchema,
  categoryId: idSchema.nullable(),
  accountId: idSchema,
  toAccountId: idSchema.nullable(),
  note: z.string().nullable(),
  createdAt: dateTimeSchema,
});
export type Transaction = z.infer<typeof transactionSchema>;

export const transactionInputSchema = z
  .object({
    type: transactionTypeSchema,
    description: z.string().trim().min(1, 'Descreva o lançamento').max(FINANCE_LIMITS.description),
    amountCents: positiveCents,
    date: dateSchema,
    categoryId: idSchema.nullish(),
    accountId: requiredId('Escolha a conta'),
    toAccountId: idSchema.nullish(),
    note: z.string().max(FINANCE_LIMITS.note).nullish(),
  })
  .refine((v) => v.type !== 'transfer' || !!v.toAccountId, {
    message: 'Escolha a conta de destino',
    path: ['toAccountId'],
  })
  .refine((v) => v.type !== 'transfer' || v.toAccountId !== v.accountId, {
    message: 'Origem e destino precisam ser contas diferentes',
    path: ['toAccountId'],
  });
export type TransactionInput = z.infer<typeof transactionInputSchema>;

export interface TransactionFilters {
  month: string;
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
}

// ---- planejamento ----------------------------------------------------------------------------

export const budgetSchema = z.object({
  categoryId: idSchema,
  month: monthSchema,
  limitCents: centsSchema.nonnegative(),
  /** Calculado pelas saídas da categoria no mês. */
  spentCents: centsSchema.nonnegative(),
});
export type Budget = z.infer<typeof budgetSchema>;

export const budgetInputSchema = z.object({
  categoryId: requiredId('Escolha a categoria'),
  month: monthSchema,
  limitCents: nonNegativeCents,
});
export type BudgetInput = z.infer<typeof budgetInputSchema>;

// ---- contas fixas ----------------------------------------------------------------------------

export const recurrenceSchema = z.object({
  id: idSchema,
  type: categoryKindSchema,
  description: z.string(),
  amountCents: centsSchema.positive(),
  categoryId: idSchema.nullable(),
  accountId: idSchema,
  dayOfMonth: z.number().int(),
  active: z.boolean(),
  /** Vencimento no mês consultado; nulo se ela não vale nele. */
  dueDate: dateSchema.nullable(),
  /** Lançamento que a pagou no mês consultado. */
  transactionId: idSchema.nullable(),
});
export type Recurrence = z.infer<typeof recurrenceSchema>;

export const recurrenceInputSchema = z.object({
  type: categoryKindSchema,
  description: z.string().trim().min(1, 'Descreva a conta fixa').max(FINANCE_LIMITS.description),
  amountCents: positiveCents,
  categoryId: idSchema.nullish(),
  accountId: requiredId('Escolha a conta'),
  dayOfMonth: z.number().int().min(1, 'Dia de 1 a 31').max(31, 'Dia de 1 a 31'),
  active: z.boolean().optional(),
});
export type RecurrenceInput = z.infer<typeof recurrenceInputSchema>;

export const launchRecurrenceInputSchema = z.object({ month: monthSchema });

// ---- metas -----------------------------------------------------------------------------------

export const financeGoalSchema = z.object({
  id: idSchema,
  name: z.string(),
  targetCents: centsSchema.positive(),
  targetDate: dateSchema.nullable(),
  accountId: idSchema.nullable(),
  savedCents: centsSchema,
  progress: z.number().int().min(0).max(100),
  remainingCents: centsSchema.nonnegative(),
  /** Quanto guardar por mês para chegar no prazo. */
  monthlyNeededCents: centsSchema.nullable(),
});
export type FinanceGoal = z.infer<typeof financeGoalSchema>;

export const financeGoalInputSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à meta').max(FINANCE_LIMITS.goalName),
  targetCents: positiveCents,
  targetDate: dateSchema.nullish(),
  accountId: idSchema.nullish(),
  savedCents: nonNegativeCents.optional(),
});
export type FinanceGoalInput = z.infer<typeof financeGoalInputSchema>;

// ---- visão geral -----------------------------------------------------------------------------

export const financeOverviewSchema = z.object({
  month: monthSchema,
  /** Saldos de hoje. O total é disponível + reservado + investido. */
  totalCents: centsSchema,
  availableCents: centsSchema,
  reservedCents: centsSchema,
  investedCents: centsSchema,
  /** Saldo antes do primeiro dia do mês. */
  openingBalanceCents: centsSchema,
  incomeCents: centsSchema,
  expenseCents: centsSchema,
  expensesByCategory: z.array(
    z.object({ categoryId: idSchema.nullable(), name: z.string(), amountCents: centsSchema }),
  ),
  /** Seis meses, do mais antigo ao mais novo, sem transferências. */
  monthly: z.array(
    z.object({ month: monthSchema, incomeCents: centsSchema, expenseCents: centsSchema }),
  ),
  budgets: z.array(budgetSchema),
});
export type FinanceOverview = z.infer<typeof financeOverviewSchema>;
