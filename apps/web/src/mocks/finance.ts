/**
 * Finanças no modo demonstração: as rotas e as contas que a API faz (saldo, visão geral, contas
 * fixas e metas). Os dados ficam no banco de exemplo (`store.ts`) e somem ao recarregar.
 */
import {
  accountInputSchema,
  accountValueInputSchema,
  budgetInputSchema,
  financeCategoryInputSchema,
  financeCategoryRenameSchema,
  financeGoalInputSchema,
  launchRecurrenceInputSchema,
  recurrenceInputSchema,
  transactionInputSchema,
  type Account,
  type FinanceCategory,
  type FinanceGoal,
  type FinanceOverview,
  type Recurrence,
  type Transaction,
  type TransactionInput,
} from '@ritmo/shared';
import { format, parseISO, subMonths } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import type { z } from 'zod';
import type { DemoDb } from './store';

export type AccountRecord = Omit<Account, 'balanceCents' | 'currentValueCents' | 'isReserved'> & {
  /** Valor informado de um investimento, e quando. */
  value: { cents: number; at: string } | null;
};
export type TransactionRecord = Transaction & { paid?: { recurrenceId: string; month: string } };
export type RecurrenceRecord = Omit<Recurrence, 'dueDate' | 'transactionId'> & { startMonth: string };
export type GoalRecord = Pick<
  FinanceGoal,
  'id' | 'name' | 'targetCents' | 'targetDate' | 'accountId' | 'savedCents'
>;

const PATH = '/api/v1/finance';
const SESSION_KEY = 'ritmo:demo-session';

const today = () => format(new Date(), 'yyyy-MM-dd');
const thisMonth = () => today().slice(0, 7);
let sequence = 0;
const newId = (prefix: string) => `${prefix}-demo-${++sequence}`;

/** Quanto o lançamento soma ou tira da conta. */
function effect(t: Transaction, accountId: string) {
  if (t.toAccountId === accountId) return t.amountCents;
  if (t.accountId !== accountId) return 0;
  return t.type === 'income' ? t.amountCents : -t.amountCents;
}

export function accountBalances(db: DemoDb): Account[] {
  return db.accounts.map(({ value, ...account }) => {
    const balanceCents = db.transactions.reduce(
      (sum, t) => sum + effect(t, account.id),
      account.initialBalanceCents,
    );
    // O valor informado segue os aportes e resgates feitos depois dele.
    const currentValueCents = value
      ? db.transactions
          .filter(
            (t) =>
              t.date > value.at.slice(0, 10) ||
              (t.date === value.at.slice(0, 10) && t.createdAt > value.at),
          )
          .reduce((sum, t) => sum + effect(t, account.id), value.cents)
      : balanceCents;
    return {
      ...account,
      isReserved: account.kind === 'reserve' || account.kind === 'investment',
      balanceCents,
      currentValueCents,
    };
  });
}

function overview(db: DemoDb, month: string): FinanceOverview {
  const accounts = accountBalances(db);
  const sum = (pred: (a: Account) => boolean) =>
    accounts.filter(pred).reduce((total, a) => total + a.currentValueCents, 0);
  const flow = (m: string, type: 'income' | 'expense') =>
    db.transactions
      .filter((t) => t.type === type && t.date.startsWith(m))
      .reduce((total, t) => total + t.amountCents, 0);

  const openingBalanceCents = db.transactions
    .filter((t) => t.date < `${month}-01` && t.type !== 'transfer')
    .reduce(
      (total, t) => total + (t.type === 'income' ? t.amountCents : -t.amountCents),
      db.accounts.reduce((total, a) => total + a.initialBalanceCents, 0),
    );

  const byCategory = new Map<string | null, number>();
  for (const t of db.transactions) {
    if (t.type !== 'expense' || !t.date.startsWith(month)) continue;
    byCategory.set(t.categoryId, (byCategory.get(t.categoryId) ?? 0) + t.amountCents);
  }

  const availableCents = sum((a) => !a.isReserved);
  const reservedCents = sum((a) => a.kind === 'reserve');
  const investedCents = sum((a) => a.kind === 'investment');
  return {
    month,
    totalCents: availableCents + reservedCents + investedCents,
    availableCents,
    reservedCents,
    investedCents,
    openingBalanceCents,
    incomeCents: flow(month, 'income'),
    expenseCents: flow(month, 'expense'),
    expensesByCategory: [...byCategory.entries()]
      .map(([categoryId, amountCents]) => ({
        categoryId,
        name: db.categories.find((c) => c.id === categoryId)?.name ?? 'Sem categoria',
        amountCents,
      }))
      .sort((a, b) => b.amountCents - a.amountCents),
    monthly: Array.from({ length: 6 }, (_, i) => {
      const m = format(subMonths(parseISO(`${month}-01`), 5 - i), 'yyyy-MM');
      return { month: m, incomeCents: flow(m, 'income'), expenseCents: flow(m, 'expense') };
    }),
    budgets: db.budgets
      .filter((b) => b.month === month)
      .map((b) => ({ ...b, spentCents: byCategory.get(b.categoryId) ?? 0 })),
  };
}

function recurrenceView(db: DemoDb, record: RecurrenceRecord, month: string): Recurrence {
  const { startMonth, ...recurrence } = record;
  const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  const day = String(Math.min(record.dayOfMonth, lastDay)).padStart(2, '0');
  return {
    ...recurrence,
    dueDate: record.active && month >= startMonth ? `${month}-${day}` : null,
    transactionId:
      db.transactions.find((t) => t.paid?.recurrenceId === record.id && t.paid.month === month)?.id ??
      null,
  };
}

function goalView(db: DemoDb, goal: GoalRecord): FinanceGoal {
  const account = accountBalances(db).find((a) => a.id === goal.accountId);
  const savedCents = account ? account.currentValueCents : goal.savedCents;
  const saved = Math.max(0, savedCents);
  const remainingCents = Math.max(0, goal.targetCents - saved);
  let monthlyNeededCents: number | null = null;
  if (remainingCents > 0 && goal.targetDate && goal.targetDate >= today()) {
    const [y = 0, m = 0] = goal.targetDate.split('-').map(Number);
    const now = new Date();
    const months = (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()) + 1;
    monthlyNeededCents = Math.ceil(remainingCents / months);
  }
  return {
    ...goal,
    savedCents,
    progress: remainingCents === 0 ? 100 : Math.floor((saved * 100) / goal.targetCents),
    remainingCents,
    monthlyNeededCents,
  };
}

// ---- Rotas ------------------------------------------------------------------------------------

const fail = (status: number, message: string) =>
  HttpResponse.json({ error: { code: String(status), message } }, { status });
const notFound = () => fail(404, 'Não encontramos este item.');
const noContent = () => new HttpResponse(null, { status: 204 });

/** Só responde com a sessão de demonstração aberta, depois de uma pequena espera. */
async function authorized(respond: () => Response | Promise<Response>) {
  await delay(60);
  let signedIn = false;
  try {
    signedIn = localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    /* sem armazenamento, sem sessão */
  }
  return signedIn ? respond() : fail(401, 'Sua sessão expirou. Entre novamente.');
}

/** Autoriza e valida o corpo do pedido. */
const withBody = <S extends z.ZodType>(
  request: Request,
  schema: S,
  respond: (input: z.output<S>) => Response,
) =>
  authorized(async () => {
    const parsed = schema.safeParse(await request.json());
    return parsed.success
      ? respond(parsed.data)
      : fail(400, parsed.error.issues[0]?.message ?? 'Dados inválidos.');
  });

const monthOf = (request: Request) =>
  new URL(request.url).searchParams.get('month') ?? thisMonth();

/** As mesmas recusas da API para um lançamento; nulo quando está tudo certo. */
function problem(db: DemoDb, input: TransactionInput) {
  const known = (id: string) => db.accounts.some((a) => a.id === id);
  if (!known(input.accountId) || (input.toAccountId && !known(input.toAccountId))) return notFound();
  if (input.date > today()) return fail(400, 'A data precisa estar entre 2000 e hoje.');
  return null;
}

function record(input: TransactionInput, id: string, createdAt: string): TransactionRecord {
  const transfer = input.type === 'transfer';
  return {
    id,
    createdAt,
    type: input.type,
    description: input.description,
    amountCents: input.amountCents,
    date: input.date,
    accountId: input.accountId,
    categoryId: transfer ? null : (input.categoryId ?? null),
    toAccountId: transfer ? (input.toAccountId ?? null) : null,
    note: input.note ?? null,
  };
}

const accountView = (db: DemoDb, id: string) => accountBalances(db).find((a) => a.id === id);

export function financeHandlers(getDb: () => DemoDb) {
  return [
    http.get(`${PATH}/overview`, ({ request }) =>
      authorized(() => HttpResponse.json(overview(getDb(), monthOf(request)))),
    ),

    // ---- contas
    http.get(`${PATH}/accounts`, () =>
      authorized(() => HttpResponse.json(accountBalances(getDb()))),
    ),
    http.post(`${PATH}/accounts`, ({ request }) =>
      withBody(request, accountInputSchema, (input) => {
        const db = getDb();
        const id = newId('acc');
        db.accounts.push({
          id,
          name: input.name,
          kind: input.kind,
          initialBalanceCents: input.initialBalanceCents ?? 0,
          archived: input.archived ?? false,
          value: null,
          valuedOn: null,
        });
        return HttpResponse.json(accountView(db, id), { status: 201 });
      }),
    ),
    http.put(`${PATH}/accounts/:id`, ({ request, params }) =>
      withBody(request, accountInputSchema, (input) => {
        const db = getDb();
        const account = db.accounts.find((a) => a.id === params.id);
        if (!account) return notFound();
        const reserved = input.kind === 'reserve' || input.kind === 'investment';
        if (!reserved && db.financeGoals.some((g) => g.accountId === account.id)) {
          return fail(409, 'Há uma meta ligada a esta conta. Desligue a meta antes de mudar o tipo.');
        }
        Object.assign(account, {
          name: input.name,
          kind: input.kind,
          initialBalanceCents: input.initialBalanceCents ?? 0,
          archived: input.archived ?? false,
        });
        if (input.kind !== 'investment') Object.assign(account, { value: null, valuedOn: null });
        return HttpResponse.json(accountView(db, account.id));
      }),
    ),
    http.put(`${PATH}/accounts/:id/value`, ({ request, params }) =>
      withBody(request, accountValueInputSchema, (input) => {
        const db = getDb();
        const account = db.accounts.find((a) => a.id === params.id);
        if (!account) return notFound();
        account.value = { cents: input.currentValueCents, at: new Date().toISOString() };
        account.valuedOn = today();
        return HttpResponse.json(accountView(db, account.id));
      }),
    ),
    http.delete(`${PATH}/accounts/:id`, ({ params }) =>
      authorized(() => {
        const db = getDb();
        if (!db.accounts.some((a) => a.id === params.id)) return notFound();
        const used =
          db.transactions.some((t) => t.accountId === params.id || t.toAccountId === params.id) ||
          db.recurrences.some((r) => r.accountId === params.id);
        if (used) {
          return fail(409, 'Esta conta tem lançamentos ou contas fixas. Arquive em vez de excluir.');
        }
        db.accounts = db.accounts.filter((a) => a.id !== params.id);
        return noContent();
      }),
    ),

    // ---- categorias
    http.get(`${PATH}/categories`, () => authorized(() => HttpResponse.json(getDb().categories))),
    http.post(`${PATH}/categories`, ({ request }) =>
      withBody(request, financeCategoryInputSchema, (input) => {
        const db = getDb();
        const taken = db.categories.some(
          (c) => c.kind === input.kind && c.name.toLowerCase() === input.name.toLowerCase(),
        );
        if (taken) return fail(409, 'Já existe uma categoria com este nome.');
        const category: FinanceCategory = { id: newId('cat'), ...input };
        db.categories.push(category);
        return HttpResponse.json(category, { status: 201 });
      }),
    ),
    http.put(`${PATH}/categories/:id`, ({ request, params }) =>
      withBody(request, financeCategoryRenameSchema, (input) => {
        const category = getDb().categories.find((c) => c.id === params.id);
        if (!category) return notFound();
        category.name = input.name;
        return HttpResponse.json(category);
      }),
    ),
    http.delete(`${PATH}/categories/:id`, ({ params }) =>
      authorized(() => {
        const db = getDb();
        db.categories = db.categories.filter((c) => c.id !== params.id);
        db.budgets = db.budgets.filter((b) => b.categoryId !== params.id);
        for (const t of db.transactions) if (t.categoryId === params.id) t.categoryId = null;
        for (const r of db.recurrences) if (r.categoryId === params.id) r.categoryId = null;
        return noContent();
      }),
    ),

    // ---- lançamentos
    http.get(`${PATH}/transactions`, ({ request }) =>
      authorized(() => {
        const query = new URL(request.url).searchParams;
        const month = monthOf(request);
        const account = query.get('accountId');
        const category = query.get('categoryId');
        const type = query.get('type');
        const list = getDb()
          .transactions.filter(
            (t) =>
              t.date.startsWith(month) &&
              (!account || t.accountId === account || t.toAccountId === account) &&
              (!category || t.categoryId === category) &&
              (!type || t.type === type),
          )
          .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
        return HttpResponse.json(list);
      }),
    ),
    http.post(`${PATH}/transactions`, ({ request }) =>
      withBody(request, transactionInputSchema, (input) => {
        const db = getDb();
        const refused = problem(db, input);
        if (refused) return refused;
        const created = record(input, newId('tx'), new Date().toISOString());
        db.transactions.push(created);
        return HttpResponse.json(created, { status: 201 });
      }),
    ),
    http.put(`${PATH}/transactions/:id`, ({ request, params }) =>
      withBody(request, transactionInputSchema, (input) => {
        const db = getDb();
        const current = db.transactions.find((t) => t.id === params.id);
        if (!current) return notFound();
        const refused = problem(db, input);
        if (refused) return refused;
        Object.assign(current, record(input, current.id, current.createdAt));
        return HttpResponse.json(current);
      }),
    ),
    http.delete(`${PATH}/transactions/:id`, ({ params }) =>
      authorized(() => {
        const db = getDb();
        if (!db.transactions.some((t) => t.id === params.id)) return notFound();
        db.transactions = db.transactions.filter((t) => t.id !== params.id);
        return noContent();
      }),
    ),

    // ---- planejamento
    http.put(`${PATH}/budgets`, ({ request }) =>
      withBody(request, budgetInputSchema, (input) => {
        const db = getDb();
        db.budgets = db.budgets.filter(
          (b) => !(b.categoryId === input.categoryId && b.month === input.month),
        );
        db.budgets.push(input);
        return HttpResponse.json(
          overview(db, input.month).budgets.find((b) => b.categoryId === input.categoryId),
        );
      }),
    ),
    http.delete(`${PATH}/budgets/:categoryId`, ({ request, params }) =>
      authorized(() => {
        const db = getDb();
        const month = monthOf(request);
        db.budgets = db.budgets.filter(
          (b) => !(b.categoryId === params.categoryId && b.month === month),
        );
        return noContent();
      }),
    ),

    // ---- contas fixas
    http.get(`${PATH}/recurrences`, ({ request }) =>
      authorized(() => {
        const db = getDb();
        const month = monthOf(request);
        const list = [...db.recurrences].sort((a, b) => a.dayOfMonth - b.dayOfMonth);
        return HttpResponse.json(list.map((r) => recurrenceView(db, r, month)));
      }),
    ),
    http.post(`${PATH}/recurrences`, ({ request }) =>
      withBody(request, recurrenceInputSchema, (input) => {
        const db = getDb();
        const created: RecurrenceRecord = {
          ...input,
          id: newId('rec'),
          categoryId: input.categoryId ?? null,
          active: input.active ?? true,
          startMonth: thisMonth(),
        };
        db.recurrences.push(created);
        return HttpResponse.json(recurrenceView(db, created, thisMonth()), { status: 201 });
      }),
    ),
    http.put(`${PATH}/recurrences/:id`, ({ request, params }) =>
      withBody(request, recurrenceInputSchema, (input) => {
        const db = getDb();
        const current = db.recurrences.find((r) => r.id === params.id);
        if (!current) return notFound();
        Object.assign(current, input, {
          categoryId: input.categoryId ?? null,
          active: input.active ?? true,
        });
        return HttpResponse.json(recurrenceView(db, current, thisMonth()));
      }),
    ),
    http.post(`${PATH}/recurrences/:id/launch`, ({ request, params }) =>
      withBody(request, launchRecurrenceInputSchema, ({ month }) => {
        const db = getDb();
        const found = db.recurrences.find((r) => r.id === params.id);
        if (!found) return notFound();
        const view = recurrenceView(db, found, month);
        if (!view.dueDate || month > thisMonth()) {
          return fail(400, 'Esta conta fixa não pode ser lançada neste mês.');
        }
        if (view.transactionId) return fail(409, 'Esta conta fixa já foi lançada neste mês.');
        const created: TransactionRecord = {
          ...record(
            { ...view, date: view.dueDate > today() ? today() : view.dueDate },
            newId('tx'),
            new Date().toISOString(),
          ),
          paid: { recurrenceId: found.id, month },
        };
        db.transactions.push(created);
        return HttpResponse.json(created, { status: 201 });
      }),
    ),
    http.delete(`${PATH}/recurrences/:id`, ({ params }) =>
      authorized(() => {
        const db = getDb();
        if (!db.recurrences.some((r) => r.id === params.id)) return notFound();
        db.recurrences = db.recurrences.filter((r) => r.id !== params.id);
        return noContent();
      }),
    ),

    // ---- metas
    http.get(`${PATH}/goals`, () =>
      authorized(() => {
        const db = getDb();
        return HttpResponse.json(db.financeGoals.map((g) => goalView(db, g)));
      }),
    ),
    http.post(`${PATH}/goals`, ({ request }) =>
      withBody(request, financeGoalInputSchema, (input) => {
        const db = getDb();
        if (input.accountId && db.financeGoals.some((g) => g.accountId === input.accountId)) {
          return fail(409, 'Esta conta já está ligada a outra meta.');
        }
        const created = goalRecord(input, newId('meta'));
        db.financeGoals.push(created);
        return HttpResponse.json(goalView(db, created), { status: 201 });
      }),
    ),
    http.put(`${PATH}/goals/:id`, ({ request, params }) =>
      withBody(request, financeGoalInputSchema, (input) => {
        const db = getDb();
        const current = db.financeGoals.find((g) => g.id === params.id);
        if (!current) return notFound();
        Object.assign(current, goalRecord(input, current.id));
        return HttpResponse.json(goalView(db, current));
      }),
    ),
    http.delete(`${PATH}/goals/:id`, ({ params }) =>
      authorized(() => {
        const db = getDb();
        if (!db.financeGoals.some((g) => g.id === params.id)) return notFound();
        db.financeGoals = db.financeGoals.filter((g) => g.id !== params.id);
        return noContent();
      }),
    ),
  ];
}

function goalRecord(input: z.output<typeof financeGoalInputSchema>, id: string): GoalRecord {
  return {
    id,
    name: input.name,
    targetCents: input.targetCents,
    targetDate: input.targetDate ?? null,
    accountId: input.accountId ?? null,
    savedCents: input.accountId ? 0 : (input.savedCents ?? 0),
  };
}
