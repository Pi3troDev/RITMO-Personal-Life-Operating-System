/**
 * Saúde no modo demonstração: registros de exemplo e as mesmas contas da API. Tudo fica na memória
 * do navegador e some ao recarregar.
 */
import {
  HEALTH_LIMITS,
  healthGoalsInputSchema,
  mealInputSchema,
  mealKindSchema,
  planDayInputSchema,
  sleepInputSchema,
  waterInputSchema,
  workoutInputSchema,
  type HealthGoals,
  type Meal,
  type PlanDay,
  type Sleep,
  type SleepInput,
  type Workout,
} from '@ritmo/shared';
import { format, startOfWeek, subDays, subWeeks } from 'date-fns';
import { delay, http, HttpResponse } from 'msw';
import { fromDateKey } from '@/lib/dates';

const PATH = '/api/v1/health';
const SESSION_KEY = 'ritmo:demo-session';
const WEEKS_SHOWN = 8;

interface HealthState {
  goals: HealthGoals;
  plan: PlanDay[];
  workouts: Workout[];
  water: Map<string, number>;
  nights: Sleep[];
  meals: Meal[];
  nextId: number;
}

const key = (date: Date) => format(date, 'yyyy-MM-dd');
const today = () => key(new Date());
const daysAgo = (n: number) => key(subDays(new Date(), n));
/** 1 = segunda … 7 = domingo. */
const weekday = (date: Date) => date.getDay() || 7;

function night(date: string, { bedTime, wakeTime, quality }: SleepInput): Sleep {
  const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const minutes = (at(wakeTime) - at(bedTime) + 24 * 60) % (24 * 60);
  return { date, bedTime, wakeTime, minutes, quality: quality ?? null };
}

function seed(): HealthState {
  const workout = (
    id: string,
    ago: number,
    title: string,
    type: Workout['type'],
    durationMinutes: number,
    distanceMeters: number | null = null,
  ): Workout => ({
    id,
    date: daysAgo(ago),
    type,
    title,
    durationMinutes,
    distanceMeters,
    effort: 3,
    notes: '',
  });
  return {
    goals: { waterGoalMl: 2000, weeklyWorkouts: 3 },
    plan: [
      {
        weekday: weekday(new Date()),
        title: 'Treino A',
        type: 'strength',
        details: 'Supino 3x10\nRemada 3x10\nAgachamento 3x12',
      },
    ],
    workouts: [
      workout('workout-1', 1, 'Caminhada no parque', 'walk', 35, 3000),
      workout('workout-2', 3, 'Treino B', 'strength', 50),
      workout('workout-3', 8, 'Caminhada', 'walk', 30, 2400),
      workout('workout-4', 10, 'Treino A', 'strength', 55),
    ],
    water: new Map([
      [today(), 750],
      [daysAgo(1), 1800],
    ]),
    nights: [
      night(today(), { bedTime: '23:20', wakeTime: '06:50', quality: 4 }),
      night(daysAgo(1), { bedTime: '00:10', wakeTime: '07:00', quality: 3 }),
    ],
    meals: [
      { id: 'meal-1', date: today(), kind: 'breakfast', description: 'Pão, ovo e café' },
      { id: 'meal-2', date: daysAgo(1), kind: 'dinner', description: 'Sopa de legumes' },
    ],
    nextId: 100,
  };
}

let state = seed();

export function resetHealth() {
  state = seed();
}

// ---- Contas -----------------------------------------------------------------------------------

const mondayOf = (date: Date) => startOfWeek(date, { weekStartsOn: 1 });

function week(start: Date) {
  const first = key(start);
  const list = state.workouts.filter((w) => key(mondayOf(fromDateKey(w.date))) === first);
  return {
    start: first,
    sessions: list.length,
    minutes: list.reduce((sum, w) => sum + w.durationMinutes, 0),
    distanceMeters: list.reduce((sum, w) => sum + (w.distanceMeters ?? 0), 0),
  };
}

const order = mealKindSchema.options;

const day = (date: string) => ({
  date,
  workouts: state.workouts.filter((w) => w.date === date),
  waterMl: state.water.get(date) ?? 0,
  sleep: state.nights.find((n) => n.date === date) ?? null,
  meals: state.meals
    .filter((m) => m.date === date)
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
});

function history(days: number) {
  return {
    days: Array.from({ length: days }, (_, i) => day(daysAgo(i))).filter(
      (d) => d.workouts.length || d.waterMl || d.sleep || d.meals.length,
    ),
    weeks: Array.from({ length: WEEKS_SHOWN }, (_, i) =>
      week(mondayOf(subWeeks(new Date(), WEEKS_SHOWN - 1 - i))),
    ),
    goals: state.goals,
  };
}

// ---- Rotas ------------------------------------------------------------------------------------

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });
const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');
const invalid = (issues: { message: string }[]) =>
  error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.');
const noContent = () => new HttpResponse(null, { status: 204 });

/** Só responde com a sessão de demonstração aberta, depois de uma pequena espera. */
async function authorized(respond: () => Response | Promise<Response>) {
  await delay(120);
  let signedIn = false;
  try {
    signedIn = localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    /* sem armazenamento, sem sessão */
  }
  return signedIn ? respond() : error(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
}

/** A data pode ser de até um ano atrás, nunca no futuro. */
const badDate = (date: string) => date > today() || date < daysAgo(HEALTH_LIMITS.pastDays);
const wrongDate = () => error(400, 'VALIDATION', 'A data precisa estar entre um ano atrás e hoje.');

/** Cria (sem `id`) ou substitui um treino ou uma refeição. */
async function saveItem<T extends { id: string; date: string }>(
  request: Request,
  schema: typeof workoutInputSchema | typeof mealInputSchema,
  list: T[],
  prefix: string,
  id?: unknown,
) {
  const current = list.find((item) => item.id === id);
  if (id !== undefined && !current) return notFound();
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return invalid(parsed.error.issues);
  const date = parsed.data.date ?? current?.date ?? today();
  if (date !== current?.date && badDate(date)) return wrongDate();
  const saved = {
    ...parsed.data,
    date,
    id: current?.id ?? `${prefix}-${state.nextId++}`,
  } as unknown as T;
  if (current) Object.assign(current, saved);
  else list.unshift(saved);
  return HttpResponse.json(saved, { status: current ? 200 : 201 });
}

function removeWhere<T>(list: T[], match: (item: T) => boolean) {
  const index = list.findIndex(match);
  if (index < 0) return notFound();
  list.splice(index, 1);
  return noContent();
}

export const healthHandlers = [
  http.get(`${PATH}/today`, () =>
    authorized(() =>
      HttpResponse.json({
        ...day(today()),
        plan: state.plan.find((p) => p.weekday === weekday(new Date())) ?? null,
        week: week(mondayOf(new Date())),
        goals: state.goals,
      }),
    ),
  ),
  http.get(`${PATH}/history`, ({ request }) =>
    authorized(() => {
      const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
      if (!(days >= 1 && days <= HEALTH_LIMITS.historyDays)) {
        return error(400, 'VALIDATION', 'O histórico vai de 1 a 90 dias.');
      }
      return HttpResponse.json(history(days));
    }),
  ),
  http.get(`${PATH}/plan`, () =>
    authorized(() => HttpResponse.json([...state.plan].sort((a, b) => a.weekday - b.weekday))),
  ),
  http.put(`${PATH}/plan/:weekday`, ({ request, params }) =>
    authorized(async () => {
      const number = Number(params.weekday);
      if (!(number >= 1 && number <= 7)) return notFound();
      const parsed = planDayInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const saved = { ...parsed.data, weekday: number };
      state.plan = [...state.plan.filter((p) => p.weekday !== number), saved];
      return HttpResponse.json(saved);
    }),
  ),
  http.delete(`${PATH}/plan/:weekday`, ({ params }) =>
    authorized(() => removeWhere(state.plan, (p) => p.weekday === Number(params.weekday))),
  ),
  http.post(`${PATH}/workouts`, ({ request }) =>
    authorized(() => saveItem(request, workoutInputSchema, state.workouts, 'workout')),
  ),
  http.put(`${PATH}/workouts/:id`, ({ request, params }) =>
    authorized(() => saveItem(request, workoutInputSchema, state.workouts, 'workout', params.id)),
  ),
  http.delete(`${PATH}/workouts/:id`, ({ params }) =>
    authorized(() => removeWhere(state.workouts, (w) => w.id === params.id)),
  ),
  http.post(`${PATH}/water`, ({ request }) =>
    authorized(async () => {
      const parsed = waterInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const date = parsed.data.date ?? today();
      if (badDate(date)) return wrongDate();
      const sum = (state.water.get(date) ?? 0) + parsed.data.amountMl;
      const totalMl = Math.max(0, Math.min(HEALTH_LIMITS.waterDayMl, sum));
      state.water.set(date, totalMl);
      return HttpResponse.json({ date, totalMl });
    }),
  ),
  http.put(`${PATH}/sleep/:date`, ({ request, params }) =>
    authorized(async () => {
      const date = String(params.date);
      const parsed = sleepInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (badDate(date)) return wrongDate();
      const saved = night(date, parsed.data);
      state.nights = [...state.nights.filter((n) => n.date !== date), saved];
      return HttpResponse.json(saved);
    }),
  ),
  http.delete(`${PATH}/sleep/:date`, ({ params }) =>
    authorized(() => removeWhere(state.nights, (n) => n.date === params.date)),
  ),
  http.post(`${PATH}/meals`, ({ request }) =>
    authorized(() => saveItem(request, mealInputSchema, state.meals, 'meal')),
  ),
  http.put(`${PATH}/meals/:id`, ({ request, params }) =>
    authorized(() => saveItem(request, mealInputSchema, state.meals, 'meal', params.id)),
  ),
  http.delete(`${PATH}/meals/:id`, ({ params }) =>
    authorized(() => removeWhere(state.meals, (m) => m.id === params.id)),
  ),
  http.put(`${PATH}/goals`, ({ request }) =>
    authorized(async () => {
      const parsed = healthGoalsInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      state.goals = parsed.data;
      return HttpResponse.json(state.goals);
    }),
  ),
];
