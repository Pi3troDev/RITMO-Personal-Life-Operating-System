/**
 * Revisões no modo demonstração. Os números são de exemplo (as tarefas concluídas vêm das tarefas da
 * demonstração); períodos com mais de oito semanas aparecem vazios. As reflexões ficam na memória do
 * navegador e somem ao recarregar.
 */
import {
  REVIEW_LIMITS,
  reviewTypeSchema,
  saveReviewInputSchema,
  type Review,
  type ReviewNumbers,
  type ReviewType,
  type Task,
} from '@ritmo/shared';
import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { fromDateKey, toDateKey } from '@/lib/dates';

const PATH = '/api/v1/reviews';
const SESSION_KEY = 'ritmo:demo-session';

interface DemoSource {
  tasks: Task[];
  user: { weekStartsOn: number };
}

/** A revisão guardada e, se concluída, o retrato dos números. */
interface Saved {
  review: Review;
  snapshot: unknown;
}

let saved: Saved[] = [];
let nextId = 0;

export function resetReviews() {
  saved = [];
  nextId = 0;
}

function periodOf(type: ReviewType, date: Date, weekStartsOn: number) {
  if (type === 'monthly') return { start: startOfMonth(date), end: endOfMonth(date) };
  const start = startOfWeek(date, { weekStartsOn: weekStartsOn as 0 | 1 });
  return { start, end: addDays(start, 6) };
}

function numbers(db: DemoSource, type: ReviewType, from: Date, to: Date): ReviewNumbers {
  const empty: ReviewNumbers = {
    tasks: null,
    habits: null,
    study: null,
    reading: null,
    finance: null,
    health: null,
    spiritual: null,
    goals: null,
    moods: null,
  };
  if (differenceInCalendarDays(new Date(), to) > 56) return empty;
  const [first, last] = [toDateKey(from), toDateKey(to)];
  const completed = db.tasks.filter((task) => {
    const day = task.completedAt ? toDateKey(new Date(task.completedAt)) : '';
    return day >= first && day <= last;
  }).length;
  const days = differenceInCalendarDays(to, from) + 1;
  const weeks = type === 'monthly' ? 4 : 1;
  return {
    tasks: { completed, unfinished: 2 * weeks },
    habits: { done: days * 2, expected: days * 3, skipped: weeks },
    study: { minutes: days * 35, sessions: days },
    reading: { pages: days * 12, days, booksFinished: type === 'monthly' ? 1 : 0 },
    finance: { incomeCents: 420000 * weeks, expenseCents: 180000 * weeks, reservedCents: 50000 * weeks },
    health: {
      workouts: 3 * weeks,
      workoutMinutes: 135 * weeks,
      waterDays: days,
      averageWaterMl: 1900,
      sleepNights: days,
      averageSleepMinutes: 430,
    },
    spiritual: { chapters: days * 2, prayerDays: days, prayers: days, prayerMinutes: days * 10 },
    goals: {
      moved: [
        {
          goalId: 'demo-goal',
          name: 'Aprender inglês',
          tasksDone: 0,
          milestonesDone: 1,
          habitDays: days,
          studyMinutes: days * 20,
        },
      ],
      idle: ['Correr 5 km'],
    },
    moods: { good: days },
  };
}

function snapshotOf(db: DemoSource, type: ReviewType, start: Date, end: Date) {
  const today = fromDateKey(toDateKey(new Date()));
  const running = today >= start && today < end;
  const previousStart =
    type === 'monthly' ? subMonths(start, 1) : subDays(start, differenceInCalendarDays(end, start) + 1);
  let previousEnd = subDays(start, 1);
  const sameDay = addDays(previousStart, differenceInCalendarDays(today, start));
  if (running && sameDay < previousEnd) previousEnd = sameDay;
  return {
    current: numbers(db, type, start, end > today ? today : end),
    previous: numbers(db, type, previousStart, previousEnd),
    comparisonStart: toDateKey(previousStart),
    comparisonEnd: toDateKey(previousEnd),
    comparedToDate: running,
  };
}

const problem = (status: number, message: string) =>
  HttpResponse.json({ error: { code: String(status), message } }, { status });

async function guard() {
  await delay(120);
  let session = false;
  try {
    session = localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    /* sem armazenamento, sem sessão */
  }
  return session ? null : problem(401, 'Sua sessão expirou. Entre novamente.');
}

export function reviewHandlers(source: () => DemoSource) {
  /** A revisão salva (se houver) e o período pedido. */
  function locate(type: ReviewType, date: string) {
    const period = periodOf(type, fromDateKey(date), source().user.weekStartsOn);
    const found =
      saved.find((s) => s.review.type === type && s.review.periodStart === date) ??
      saved.find((s) => s.review.type === type && s.review.periodStart === toDateKey(period.start));
    const start = found ? fromDateKey(found.review.periodStart) : period.start;
    const end = found ? fromDateKey(found.review.periodEnd) : period.end;
    return { found, start, end };
  }

  function overview(type: ReviewType, date: string) {
    const { found, start, end } = locate(type, date);
    const before = periodOf(type, subDays(start, 1), source().user.weekStartsOn);
    const previous = saved.find(
      (s) => s.review.type === type && s.review.periodStart === toDateKey(before.start),
    );
    return {
      type,
      periodStart: toDateKey(start),
      periodEnd: toDateKey(end),
      today: toDateKey(new Date()),
      snapshot: found?.snapshot ?? snapshotOf(source(), type, start, end),
      review: found?.review ?? null,
      previousFocus: previous?.review.nextFocus ?? '',
    };
  }

  return [
    http.get(`${PATH}/:type`, async ({ request, params }) => {
      const denied = await guard();
      if (denied) return denied;
      const type = reviewTypeSchema.safeParse(params.type);
      if (!type.success) return problem(400, 'Tipo de revisão inválido.');
      const date = new URL(request.url).searchParams.get('date') ?? toDateKey(new Date());
      return HttpResponse.json(overview(type.data, date));
    }),
    http.put(`${PATH}/:type/:date`, async ({ request, params }) => {
      const denied = await guard();
      if (denied) return denied;
      const type = reviewTypeSchema.safeParse(params.type);
      const input = saveReviewInputSchema.safeParse(await request.json());
      if (!type.success || !input.success) return problem(400, 'Dados inválidos.');
      const { wentWell, improve, nextFocus, complete } = input.data;
      const { found, start, end } = locate(type.data, String(params.date));
      const now = new Date().toISOString();
      const entry: Saved = found ?? {
        review: {
          id: `review-${++nextId}`,
          type: type.data,
          periodStart: toDateKey(start),
          periodEnd: toDateKey(end),
          wentWell: '',
          improve: '',
          nextFocus: '',
          completedAt: null,
          updatedAt: now,
        },
        snapshot: null,
      };
      entry.review = {
        ...entry.review,
        wentWell,
        improve,
        nextFocus,
        completedAt: complete ? (entry.review.completedAt ?? now) : null,
        updatedAt: now,
      };
      entry.snapshot = complete ? (entry.snapshot ?? snapshotOf(source(), type.data, start, end)) : null;
      if (!found) saved.push(entry);
      return HttpResponse.json(overview(type.data, entry.review.periodStart));
    }),
    http.get(PATH, async ({ request }) => {
      const denied = await guard();
      if (denied) return denied;
      const query = new URL(request.url).searchParams;
      const page = Number(query.get('page') ?? '0');
      const all = saved
        .map((s) => s.review)
        .filter((review) => review.type === query.get('type'))
        .sort((a, b) => b.periodStart.localeCompare(a.periodStart));
      const size = REVIEW_LIMITS.pageSize;
      return HttpResponse.json({
        items: all.slice(page * size, (page + 1) * size),
        page,
        size,
        totalItems: all.length,
        totalPages: Math.ceil(all.length / size),
      });
    }),
    http.delete(`${PATH}/:id`, async ({ params }) => {
      const denied = await guard();
      if (denied) return denied;
      const index = saved.findIndex((s) => s.review.id === params.id);
      if (index < 0) return problem(404, 'Revisão não encontrada.');
      saved.splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
