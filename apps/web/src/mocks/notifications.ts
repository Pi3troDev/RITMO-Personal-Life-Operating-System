/**
 * Notificações no modo demonstração: os mesmos avisos que a API calcula, a partir dos dados de
 * exemplo. O que foi lido, dispensado e as preferências ficam na memória e somem ao recarregar.
 */
import {
  markNotificationInputSchema,
  NOTIFICATION_LIMITS,
  notificationPreferencesSchema,
  type Notification,
  type NotificationPreferences,
  type NotificationType,
} from '@ritmo/shared';
import { addDays, format } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { agendaItems } from './domain';
import { englishAgendaItems } from './english';
import { accountBalances } from './finance';
import type { DemoDb } from './store';

const PATH = '/api/v1/notifications';
const SESSION_KEY = 'ritmo:demo-session';
const KEYWORDS = ['inglês', 'ingles', 'english', 'conversação', 'conversation'];

type Candidate = Omit<Notification, 'read'>;

const DEFAULTS: NotificationPreferences = {
  tasks: true,
  events: true,
  english: true,
  habits: true,
  bills: true,
  goals: true,
  financeGoals: true,
  dayStart: '00:00',
};

const WANTED: Record<NotificationType, Exclude<keyof NotificationPreferences, 'dayStart'>> = {
  task: 'tasks',
  event: 'events',
  english: 'english',
  habit: 'habits',
  bill: 'bills',
  goal: 'goals',
  finance_goal: 'financeGoals',
};

let preferences = DEFAULTS;
let marks = new Map<string, 'read' | 'dismissed'>();

/** Volta ao estado inicial (usado nos testes e ao criar uma conta demo). */
export function resetNotifications() {
  preferences = DEFAULTS;
  marks = new Map();
}

function candidates(db: DemoDb, now = new Date()): Candidate[] {
  const day = (date: Date) => format(date, 'yyyy-MM-dd');
  const today = day(now);
  const month = today.slice(0, 7);
  const tomorrow = day(addDays(now, 1));
  const dayStarted = format(now, 'HH:mm') >= preferences.dayStart;
  const out: Candidate[] = [];
  const add = (
    type: NotificationType,
    ref: string,
    period: string,
    title: string,
    date: string,
    extra: Partial<Candidate> = {},
  ) =>
    out.push({ key: `${type}:${ref}:${period}`, type, title, date, time: null, overdue: false, ...extra });

  for (const task of db.tasks) {
    if (!task.dueDate || task.status === 'done' || task.dueDate > today) continue;
    const overdue = task.dueDate < today;
    if (overdue || dayStarted) add('task', task.id, today, task.title, task.dueDate, { overdue });
  }

  const agenda = [...agendaItems(db, today, tomorrow), ...englishAgendaItems(today, tomorrow)];
  for (const item of agenda) {
    if (item.kind === 'task' || item.status !== 'scheduled' || new Date(item.end) <= now) continue;
    const start = new Date(item.start);
    const lesson = preferences.english && KEYWORDS.some((w) => item.title.toLowerCase().includes(w));
    add(lesson ? 'english' : 'event', item.refId, day(start), item.title, day(start), {
      time: item.allDay ? null : format(start, 'HH:mm'),
    });
  }

  for (const habit of dayStarted ? db.habits : []) {
    const pending =
      habit.status === 'active' &&
      habit.weekdays.includes(now.getDay()) &&
      !db.checkins.some((c) => c.habitId === habit.id && c.date === today);
    if (pending) add('habit', habit.id, today, habit.name, today);
  }

  for (const bill of db.recurrences) {
    const paid = db.transactions.some((t) => t.paid?.recurrenceId === bill.id && t.paid.month === month);
    if (!bill.active || bill.type !== 'expense' || bill.startMonth > month || paid) continue;
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const due = `${month}-${String(Math.min(bill.dayOfMonth, lastDay)).padStart(2, '0')}`;
    add('bill', bill.id, month, bill.description, due, { overdue: due < today });
  }

  const deadline = (type: 'goal' | 'finance_goal', id: string, title: string, date: string) => {
    const overdue = date < today;
    add(type, id, overdue ? `${date}:late` : date, title, date, { overdue });
  };
  for (const goal of db.goals) {
    if (goal.status === 'active' && goal.targetDate && goal.targetDate <= day(addDays(now, 7))) {
      deadline('goal', goal.id, goal.name, goal.targetDate);
    }
  }
  const accounts = accountBalances(db);
  for (const goal of db.financeGoals) {
    const saved = goal.accountId
      ? (accounts.find((a) => a.id === goal.accountId)?.currentValueCents ?? 0)
      : goal.savedCents;
    if (saved < goal.targetCents && goal.targetDate && goal.targetDate <= day(addDays(now, 30))) {
      deadline('finance_goal', goal.id, goal.name, goal.targetDate);
    }
  }

  return out
    .filter((notice) => preferences[WANTED[notice.type]])
    .sort(
      (a, b) =>
        Number(b.overdue) - Number(a.overdue) ||
        a.date.localeCompare(b.date) ||
        (a.time ?? '99').localeCompare(b.time ?? '99') ||
        a.title.localeCompare(b.title),
    );
}

function list(db: DemoDb) {
  const perType = new Map<NotificationType, number>();
  let truncated = false;
  const items: Notification[] = [];
  for (const notice of candidates(db)) {
    if (marks.get(notice.key) === 'dismissed') continue;
    const count = (perType.get(notice.type) ?? 0) + 1;
    perType.set(notice.type, count);
    if (count > NOTIFICATION_LIMITS.perType) truncated = true;
    else items.push({ ...notice, read: marks.has(notice.key) });
  }
  return {
    today: format(new Date(), 'yyyy-MM-dd'),
    items,
    unread: items.filter((item) => !item.read).length,
    truncated,
  };
}

const fail = (status: number, message: string) =>
  HttpResponse.json({ error: { code: `HTTP_${status}`, message } }, { status });

async function authorized(handler: () => Response | Promise<Response>) {
  await delay(120);
  if (localStorage.getItem(SESSION_KEY) !== '1') return fail(401, 'Sua sessão expirou. Entre novamente.');
  return handler();
}

export function notificationHandlers(getDb: () => DemoDb) {
  return [
    http.get(PATH, () => authorized(() => HttpResponse.json(list(getDb())))),
    http.put(`${PATH}/state`, ({ request }) =>
      authorized(async () => {
        const parsed = markNotificationInputSchema.strict().safeParse(await request.json());
        if (!parsed.success) return fail(400, 'Dados inválidos.');
        const { key, state } = parsed.data;
        if (!marks.has(key) && !candidates(getDb()).some((n) => n.key === key)) {
          return fail(404, 'Aviso não encontrado.');
        }
        if (marks.get(key) !== 'dismissed') marks.set(key, state);
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.post(`${PATH}/read-all`, () =>
      authorized(() => {
        for (const item of list(getDb()).items) if (!item.read) marks.set(item.key, 'read');
        return new HttpResponse(null, { status: 204 });
      }),
    ),
    http.get(`${PATH}/preferences`, () => authorized(() => HttpResponse.json(preferences))),
    http.put(`${PATH}/preferences`, ({ request }) =>
      authorized(async () => {
        const parsed = notificationPreferencesSchema.strict().safeParse(await request.json());
        if (!parsed.success) return fail(400, 'Dados inválidos.');
        preferences = parsed.data;
        return HttpResponse.json(preferences);
      }),
    ),
  ];
}
