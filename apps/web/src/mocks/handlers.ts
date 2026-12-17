import {
  createCaptureInputSchema,
  createEventInputSchema,
  createProjectInputSchema,
  createPostItInputSchema,
  createShortcutInputSchema,
  createTaskInputSchema,
  updateEventInputSchema,
  updateProjectInputSchema,
  type CalendarEvent,
  type PostIt,
  type Shortcut,
  createTransactionInputSchema,
  loginInputSchema,
  registerInputSchema,
  setFocusInputSchema,
  updateTaskInputSchema,
  upsertCheckinInputSchema,
  habitInputSchema,
  type HabitInput,
  goalInputSchema,
  dreamInputSchema,
  DREAM_IMAGE_TYPES,
  DREAM_LIMITS,
  type DreamInput,
  type Goal,
  type GoalInput,
  upsertReflectionInputSchema,
  upsertBudgetInputSchema,
  studySessionInputSchema,
  studyTopicInputSchema,
  studyTrackInputSchema,
  STUDY_LIMITS,
  devBugInputSchema,
  devIdeaInputSchema,
  devJobInputSchema,
  devSkillInputSchema,
  DEV_LIMITS,
  type DevSkillInput,
  type StudySessionInput,
  type StudyTopicInput,
  type StudyTrackInput,
  type Task,
} from '@ritmo/shared';
import { eachDayOfInterval, format } from 'date-fns';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { http, HttpResponse, delay } from 'msw';
import {
  accountBalances,
  agendaItems,
  dayOverview,
  financeOverview,
  goalView,
  habitView,
  projectView,
} from './domain';
import { boardHandlers } from './boards';
import { portfolioHandlers } from './portfolio';
import { dreamOfDay, dreamView, type DreamRecord } from './dreams';
import { englishAgendaItems, englishHandlers, resetEnglish } from './english';
import { cardHandlers, resetCardsDemo } from './english-cards';
import { readingHandlers, resetReading } from './reading';
import { createDemoDb, type DemoDb, type ProjectRecord } from './store';
import {
  studySessionsBetween,
  studySummary,
  studyTrackView,
  type StudyTrackRecord,
} from './studies';

/** Os campos da habilidade; `knownAt` é do servidor: nasce ao virar "já sei" e some ao sair. */
function skillFields(input: DevSkillInput, knownAt: string | null) {
  return {
    catalogKey: input.catalogKey ?? null,
    area: input.area,
    name: input.name,
    status: input.status,
    knownAt: input.status === 'known' ? (knownAt ?? new Date().toISOString()) : null,
  };
}

/** O projeto informado precisa existir. */
const knownProject = (id: string | null | undefined) => !id || db.projects.some((p) => p.id === id);

const skillBody = devSkillInputSchema.strict();
const bugBody = devBugInputSchema.strict();
const ideaBody = devIdeaInputSchema.strict();
const jobBody = devJobInputSchema.strict();

type Ctx = { request: Request; params: Record<string, unknown> };

/** Os campos do formulário no formato guardado. */
function habitFields(input: HabitInput) {
  return {
    name: input.name,
    icon: input.icon,
    color: input.color,
    areaId: input.areaId ?? null,
    weekdays: input.weekdays,
    suggestedTime: input.suggestedTime ?? null,
    targetType: input.targetType,
    targetValue: input.targetValue ?? null,
    targetUnit: input.targetUnit ?? null,
    notes: input.notes ?? null,
    status: input.status ?? ('active' as const),
  };
}

function newGoal(input: GoalInput): Goal {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    description: input.description ?? null,
    category: input.category,
    color: input.color,
    icon: input.icon,
    areaId: input.areaId ?? null,
    status: 'active',
    startDate: toDateKey(new Date()),
    targetDate: input.targetDate ?? null,
    progressMode: input.progressMode,
    progress: 0,
    metric: input.metric ? { ...input.metric, current: 0 } : null,
    linkedAccountId: null,
    milestones: (input.milestones ?? []).map(({ title }, position) => ({
      id: crypto.randomUUID(),
      title,
      done: false,
      dueDate: null,
      completedAt: null,
      position,
    })),
    habitIds: [],
    openTaskCount: 0,
    doneTaskCount: 0,
    lastActivityAt: null,
    history: [],
    createdAt: new Date().toISOString(),
  };
}

/** Como a API: campos desconhecidos são rejeitados. */
const trackBody = studyTrackInputSchema.strict();
const topicBody = studyTopicInputSchema.strict();
const sessionBody = studySessionInputSchema.strict();

/** Os campos da trilha no formato guardado; `null` quando o objetivo não existe. */
function trackFields(input: StudyTrackInput, color: StudyTrackRecord['color']) {
  if (input.goalId && !db.goals.some((g) => g.id === input.goalId)) return null;
  return {
    name: input.name,
    description: input.description ?? null,
    color: input.color ?? color,
    goalId: input.goalId ?? null,
    weeklyTargetMinutes: input.weeklyTargetMinutes ?? null,
    status: input.status ?? ('active' as const),
  };
}

function topicFields(input: StudyTopicInput, completedAt: string | null) {
  const status = input.status ?? ('planned' as const);
  return {
    title: input.title,
    status,
    plannedFor: input.plannedFor ?? null,
    link: input.link ?? null,
    completedAt: status === 'done' ? (completedAt ?? new Date().toISOString()) : null,
  };
}

/** Confere trilha, tópico e data como a API faz. Devolve os campos ou a resposta de erro. */
function sessionFields(input: StudySessionInput) {
  if (input.date > toDateKey(new Date())) {
    return { error: error(400, 'VALIDATION', 'A data não pode estar no futuro.') };
  }
  const topic = input.topicId ? db.studyTopics.find((t) => t.id === input.topicId) : undefined;
  if (input.topicId && !topic) return { error: notFound() };
  if (topic && input.trackId && topic.trackId !== input.trackId) {
    return { error: error(400, 'VALIDATION', 'O tópico é de outra trilha.') };
  }
  const trackId = topic?.trackId ?? input.trackId ?? null;
  if (trackId && !db.studyTracks.some((t) => t.id === trackId)) return { error: notFound() };
  if (topic?.status === 'planned') topic.status = 'studying';
  return {
    fields: {
      trackId,
      topicId: topic?.id ?? null,
      date: input.date,
      minutes: input.minutes,
      title: input.title,
      notes: input.notes ?? '',
    },
  };
}

const dreamBody = dreamInputSchema.strict();

function dreamResponse(dream: DreamRecord) {
  const goal = db.goals.find((g) => g.id === dream.goalId);
  return dreamView(db, dream, goal ? goalView(db, goal).progress : null);
}

/** Os campos do sonho no formato guardado; `null` quando o objetivo não existe. */
function dreamFields(input: DreamInput, achievedAt: string | null) {
  if (input.goalId && !db.goals.some((g) => g.id === input.goalId)) return null;
  return {
    title: input.title,
    why: input.why,
    targetDate: input.targetDate ?? null,
    goalId: input.goalId ?? null,
    manualProgress: input.manualProgress,
    achievedAt: input.achieved ? (achievedAt ?? new Date().toISOString()) : null,
  };
}

const dateParam = (request: Request) =>
  new URL(request.url).searchParams.get('date') ?? toDateKey(new Date());

/** Cada hábito aponta para no máximo um objetivo; lista omitida mantém os vínculos. */
function linkHabits(goalId: string, habitIds: string[] | undefined) {
  if (!habitIds) return;
  for (const habit of db.habits) {
    if (habitIds.includes(habit.id)) habit.goalId = goalId;
    else if (habit.goalId === goalId) habit.goalId = null;
  }
  for (const goal of db.goals) {
    goal.habitIds = goal.id === goalId ? habitIds : goal.habitIds.filter((id) => !habitIds.includes(id));
  }
}

const SESSION_KEY = 'ritmo:demo-session';
const API = '/api/v1';

let db: DemoDb = createDemoDb();
let nextId = 1000;
const newId = (prefix: string) => `${prefix}-${++nextId}`;

function hasSession(): boolean {
  try {
    return localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}
function setSession(on: boolean) {
  try {
    if (on) localStorage.setItem(SESSION_KEY, '1');
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable: the demo session just lasts until reload */
  }
}

const error = (status: number, code: string, message: string, details?: unknown) =>
  HttpResponse.json({ error: { code, message, details } }, { status });

const unauthorized = () => error(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este item.');

function invalid(issues: { message: string; path: PropertyKey[] }[]) {
  return error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.', issues);
}

/** Wraps a resolver so it answers 401 without a demo session and simulates a short latency. */
function guarded<T extends (...args: never[]) => Response | Promise<Response>>(handler: T) {
  return (async (...args: Parameters<T>) => {
    await delay(120);
    if (!hasSession()) return unauthorized();
    return handler(...args);
  }) as T;
}

function taskWithBoardStatus(task: Task, columnId: string): Task {
  const column = db.board.columns.find((c) => c.id === columnId);
  if (!column) return task;
  const done = column.statusCategory === 'done';
  return {
    ...task,
    columnId,
    status: column.statusCategory,
    completedAt: done ? (task.completedAt ?? new Date().toISOString()) : null,
  };
}

/** Atalhos do modo demonstração (somem ao recarregar). */
let shortcuts: Shortcut[] = [];
const shortcutLogos = new Map<string, Blob>();
let postIts: PostIt[] = [];

export const handlers = [
  ...boardHandlers,
  ...portfolioHandlers,
  ...englishHandlers,
  ...cardHandlers,
  ...readingHandlers,
  // ---- auth ---------------------------------------------------------------------------------
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(300);
    const parsed = loginInputSchema.safeParse(await request.json());
    if (!parsed.success) return invalid(parsed.error.issues);
    setSession(true);
    return HttpResponse.json({ accessToken: 'demo-token', user: db.user });
  }),
  http.post(`${API}/auth/register`, async ({ request }) => {
    await delay(300);
    const parsed = registerInputSchema.safeParse(await request.json());
    if (!parsed.success) return invalid(parsed.error.issues);
    db = createDemoDb();
    resetEnglish();
    resetCardsDemo();
    resetReading();
    db.user = { ...db.user, name: parsed.data.name, email: parsed.data.email };
    setSession(true);
    return HttpResponse.json({ accessToken: 'demo-token', user: db.user }, { status: 201 });
  }),
  http.post(`${API}/auth/refresh`, async () => {
    await delay(80);
    if (!hasSession()) return unauthorized();
    return HttpResponse.json({ accessToken: 'demo-token', user: db.user });
  }),
  http.post(`${API}/auth/logout`, async () => {
    setSession(false);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${API}/me`, guarded(() => HttpResponse.json(db.user))),

  // ---- areas --------------------------------------------------------------------------------
  http.get(`${API}/areas`, guarded(() => HttpResponse.json(db.areas))),

  // ---- desempenho ---------------------------------------------------------------------------
  http.get(
    `${API}/performance`,
    guarded(({ request }: { request: Request }) => {
      const query = new URL(request.url).searchParams;
      const from = query.get('from') ?? '';
      const to = query.get('to') ?? '';
      const done = db.tasks.filter((t) => {
        if (!t.completedAt) return false;
        const day = toDateKey(new Date(t.completedAt));
        return day >= from && day <= to;
      });
      const days = eachDayOfInterval({ start: fromDateKey(from), end: fromDateKey(to) }).map((date) => {
        const key = toDateKey(date);
        return {
          date: key,
          tasksDone: done.filter((t) => toDateKey(new Date(t.completedAt!)) === key).length,
          events: 0,
          mood: db.reflections[key]?.mood ?? null,
        };
      });
      const areas = [...new Set(done.map((t) => t.areaId ?? null))].map((areaId) => {
        const own = done.filter((t) => (t.areaId ?? null) === areaId);
        return { areaId, tasksDone: own.length, minutes: own.reduce((sum, t) => sum + (t.estimateMinutes ?? 0), 0) };
      });
      areas.sort((a, b) => b.tasksDone - a.tasksDone);
      return HttpResponse.json({ from, to, days, areas, previousTasksDone: 0, comparedToDate: false });
    }),
  ),

  // ---- post-its -----------------------------------------------------------------------------
  http.get(`${API}/post-its`, guarded(() => HttpResponse.json(postIts))),
  http.post(
    `${API}/post-its`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createPostItInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const created = { id: crypto.randomUUID(), ...parsed.data, pinned: parsed.data.pinned ?? false };
      postIts.unshift(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/post-its/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = createPostItInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const current = postIts.find((n) => n.id === params.id);
      if (!current) return notFound();
      Object.assign(current, parsed.data);
      postIts.sort((a, b) => Number(b.pinned) - Number(a.pinned));
      return HttpResponse.json(current);
    }),
  ),
  http.delete(
    `${API}/post-its/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      postIts = postIts.filter((n) => n.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- shortcuts ----------------------------------------------------------------------------
  http.get(`${API}/shortcuts`, guarded(() => HttpResponse.json(shortcuts))),
  http.post(
    `${API}/shortcuts`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createShortcutInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const created = { id: crypto.randomUUID(), ...parsed.data, logoUpdatedAt: null };
      shortcuts.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/shortcuts/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = createShortcutInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const current = shortcuts.find((s) => s.id === params.id);
      if (!current) return notFound();
      Object.assign(current, parsed.data);
      return HttpResponse.json(current);
    }),
  ),
  http.put(
    `${API}/shortcuts/:id/logo`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const current = shortcuts.find((s) => s.id === params.id);
      const file = (await request.formData()).get('file');
      if (!current || !(file instanceof Blob)) return notFound();
      shortcutLogos.set(current.id, file);
      current.logoUpdatedAt = new Date().toISOString();
      return HttpResponse.json(current);
    }),
  ),
  http.get(
    `${API}/shortcuts/:id/logo`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const logo = shortcutLogos.get(String(params.id));
      return logo ? new HttpResponse(logo, { headers: { 'Content-Type': logo.type } }) : notFound();
    }),
  ),
  http.delete(
    `${API}/shortcuts/:id/logo`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const current = shortcuts.find((s) => s.id === params.id);
      if (current) current.logoUpdatedAt = null;
      shortcutLogos.delete(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.delete(
    `${API}/shortcuts/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      shortcuts = shortcuts.filter((s) => s.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- day ----------------------------------------------------------------------------------
  http.get(
    `${API}/day`,
    guarded(({ request }: { request: Request }) => {
      const date = new URL(request.url).searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd');
      return HttpResponse.json(dayOverview(db, date));
    }),
  ),
  http.put(
    `${API}/day/:date/focus`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = setFocusInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      db.focus[String(params.date)] = parsed.data.taskIds;
      return HttpResponse.json(dayOverview(db, String(params.date)));
    }),
  ),
  http.put(
    `${API}/day/:date/reflection`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = upsertReflectionInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const date = String(params.date);
      db.reflections[date] = { date, ...parsed.data, updatedAt: new Date().toISOString() };
      return HttpResponse.json(db.reflections[date]);
    }),
  ),
  http.get(
    `${API}/reflections`,
    guarded(() =>
      HttpResponse.json(Object.values(db.reflections).sort((a, b) => b.date.localeCompare(a.date))),
    ),
  ),

  // ---- tasks & board ------------------------------------------------------------------------
  http.get(`${API}/boards/default`, guarded(() => HttpResponse.json(db.board))),
  http.get(
    `${API}/tasks`,
    guarded(({ request }: { request: Request }) => {
      const search = new URL(request.url).searchParams;
      const view = search.get('view') ?? 'all';
      const projectId = search.get('projectId');
      const today = format(new Date(), 'yyyy-MM-dd');
      const open = (t: Task) => t.status !== 'done';
      const filters: Record<string, (t: Task) => boolean> = {
        all: () => true,
        today: (t) => open(t) && (t.dueDate === today || (t.scheduledStart?.startsWith(today) ?? false)),
        upcoming: (t) => open(t) && !!t.dueDate && t.dueDate > today,
        overdue: (t) => open(t) && !!t.dueDate && t.dueDate < today,
        done: (t) => !open(t),
      };
      const filter = filters[view] ?? filters.all!;
      return HttpResponse.json(
        db.tasks
          .filter((t) => (!projectId || t.projectId === projectId) && filter(t))
          .sort((a, b) => a.position - b.position),
      );
    }),
  ),
  http.post(
    `${API}/tasks`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createTaskInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const input = parsed.data;
      const now = new Date().toISOString();
      const id = newId('task');
      const base: Task = {
        id,
        title: input.title,
        description: input.description ?? null,
        status: 'todo',
        priority: input.priority ?? 'none',
        areaId: input.areaId ?? null,
        projectId: input.projectId ?? null,
        goalId: input.goalId ?? null,
        boardId: db.board.id,
        columnId: 'col-todo',
        position: Date.now(),
        dueDate: input.dueDate ?? null,
        scheduledStart: input.scheduledStart ?? null,
        estimateMinutes: input.estimateMinutes ?? null,
        spentMinutes: 0,
        tags: input.tags ?? [],
        checklist: (input.checklist ?? []).map((c, i) => ({ id: `${id}-c${i}`, title: c.title, done: false })),
        recurrence: input.recurrence ?? null,
        notes: input.notes ?? null,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      const task = taskWithBoardStatus(base, input.columnId ?? 'col-todo');
      db.tasks.push(task);
      return HttpResponse.json(task, { status: 201 });
    }),
  ),
  http.patch(
    `${API}/tasks/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = updateTaskInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const index = db.tasks.findIndex((t) => t.id === params.id);
      const current = db.tasks[index];
      if (!current) return notFound();

      const { status, columnId, ...rest } = parsed.data;
      let next: Task = {
        ...current,
        ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)),
        updatedAt: new Date().toISOString(),
      } as Task;

      // The column decides the status. A bare status change picks the first column with it.
      const targetColumn =
        columnId ?? (status ? db.board.columns.find((c) => c.statusCategory === status)?.id : undefined);
      if (targetColumn) next = taskWithBoardStatus(next, targetColumn);
      db.tasks[index] = next;
      return HttpResponse.json(next);
    }),
  ),
  http.delete(
    `${API}/tasks/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const before = db.tasks.length;
      db.tasks = db.tasks.filter((t) => t.id !== params.id);
      return db.tasks.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- habits -------------------------------------------------------------------------------
  http.get(
    `${API}/habits`,
    guarded(() => HttpResponse.json(db.habits.map((habit) => habitView(db, habit)))),
  ),
  http.post(
    `${API}/habits`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = habitInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const created = { ...habitFields(parsed.data), id: crypto.randomUUID(), goalId: null, createdAt: new Date().toISOString() };
      db.habits.push(created);
      return HttpResponse.json(habitView(db, created), { status: 201 });
    }),
  ),
  http.put(
    `${API}/habits/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = habitInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const habit = db.habits.find((item) => item.id === params.id);
      if (!habit) return notFound();
      Object.assign(habit, habitFields(parsed.data));
      return HttpResponse.json(habitView(db, habit));
    }),
  ),
  http.delete(
    `${API}/habits/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      db.habits = db.habits.filter((item) => item.id !== params.id);
      db.checkins = db.checkins.filter((c) => c.habitId !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    `${API}/habits/checkins`,
    guarded(({ request }: { request: Request }) => {
      const query = new URL(request.url).searchParams;
      const from = query.get('from') ?? '';
      const to = query.get('to') ?? '9999';
      return HttpResponse.json(db.checkins.filter((c) => c.date >= from && c.date <= to));
    }),
  ),
  http.put(
    `${API}/habits/:id/checkins/:date`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = upsertCheckinInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const habit = db.habits.find((item) => item.id === params.id);
      if (!habit) return notFound();
      const date = String(params.date);
      const skipped = parsed.data.status === 'skipped';
      const value = skipped ? null : (parsed.data.value ?? habit.targetValue);
      const partial = value !== null && habit.targetValue !== null && value < habit.targetValue;
      const checkin = {
        habitId: habit.id,
        date,
        status: skipped ? ('skipped' as const) : partial ? ('partial' as const) : ('done' as const),
        value,
      };
      db.checkins = db.checkins.filter((c) => !(c.habitId === habit.id && c.date === date));
      db.checkins.push(checkin);
      return HttpResponse.json(checkin);
    }),
  ),
  http.delete(
    `${API}/habits/:id/checkins/:date`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      db.checkins = db.checkins.filter(
        (c) => !(c.habitId === params.id && c.date === String(params.date)),
      );
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- sonhos -------------------------------------------------------------------------------
  http.get(`${API}/dreams`, guarded(() => HttpResponse.json(db.dreams.map(dreamResponse)))),
  http.get(
    `${API}/dreams/today`,
    guarded(({ request }: { request: Request }) => {
      const dream = dreamOfDay(db, dateParam(request));
      return dream ? HttpResponse.json(dreamResponse(dream)) : new HttpResponse(null, { status: 204 });
    }),
  ),
  http.post(
    `${API}/dreams`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = dreamBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (db.dreams.length >= DREAM_LIMITS.count) {
        return error(409, 'LIMIT', `O mural comporta até ${DREAM_LIMITS.count} sonhos.`);
      }
      const fields = dreamFields(parsed.data, null);
      if (!fields) return notFound();
      const created = { id: newId('dream'), createdAt: new Date().toISOString(), ...fields };
      db.dreams.push(created);
      return HttpResponse.json(dreamResponse(created), { status: 201 });
    }),
  ),
  http.put(
    `${API}/dreams/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const dream = db.dreams.find((d) => d.id === params.id);
      const parsed = dreamBody.safeParse(await request.json());
      if (!dream) return notFound();
      if (!parsed.success) return invalid(parsed.error.issues);
      const fields = dreamFields(parsed.data, dream.achievedAt);
      if (!fields) return notFound();
      Object.assign(dream, fields);
      return HttpResponse.json(dreamResponse(dream));
    }),
  ),
  http.delete(
    `${API}/dreams/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      db.dreams = db.dreams.filter((d) => d.id !== params.id);
      db.dreamImages.delete(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.put(
    `${API}/dreams/:id/image`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const dream = db.dreams.find((d) => d.id === params.id);
      if (!dream) return notFound();
      const file = (await request.formData()).get('file');
      if (!(file instanceof Blob) || !(DREAM_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        return error(400, 'VALIDATION', 'Escolha uma foto em JPEG ou PNG.');
      }
      if (file.size > DREAM_LIMITS.imageBytes) {
        return error(413, 'TOO_LARGE', 'A foto passa de 8 MB.');
      }
      const version = (db.dreamImages.get(dream.id)?.version ?? 0) + 1;
      db.dreamImages.set(dream.id, { body: file, type: file.type, version });
      return HttpResponse.json(dreamResponse(dream));
    }),
  ),
  http.get(
    `${API}/dreams/:id/image`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const image = db.dreamImages.get(String(params.id));
      if (!image) return notFound();
      return new HttpResponse(image.body, { headers: { 'Content-Type': image.type } });
    }),
  ),
  http.delete(
    `${API}/dreams/:id/image`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      db.dreamImages.delete(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- goals --------------------------------------------------------------------------------
  http.get(`${API}/goals`, guarded(() => HttpResponse.json(db.goals.map((g) => goalView(db, g))))),
  http.patch(
    `${API}/goals/:goalId/milestones/:milestoneId`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const body = (await request.json()) as { done?: boolean };
      const goal = db.goals.find((g) => g.id === params.goalId);
      const milestone = goal?.milestones.find((m) => m.id === params.milestoneId);
      if (!goal || !milestone) return notFound();
      milestone.done = body.done ?? milestone.done;
      milestone.completedAt = milestone.done ? new Date().toISOString() : null;
      goal.lastActivityAt = new Date().toISOString();
      return HttpResponse.json(goalView(db, goal));
    }),
  ),
  http.post(
    `${API}/goals`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = goalInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const created = newGoal(parsed.data);
      db.goals.push(created);
      linkHabits(created.id, parsed.data.habitIds);
      return HttpResponse.json(goalView(db, created), { status: 201 });
    }),
  ),
  http.put(
    `${API}/goals/:goalId`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const goal = db.goals.find((g) => g.id === params.goalId);
      const parsed = goalInputSchema.safeParse(await request.json());
      if (!goal) return notFound();
      if (!parsed.success) return invalid(parsed.error.issues);
      const { milestones: _ignored, habitIds, metric, ...fields } = parsed.data;
      Object.assign(goal, fields, {
        metric: metric ? { ...metric, current: goal.metric?.current ?? 0 } : null,
        status: fields.status ?? goal.status,
      });
      linkHabits(goal.id, habitIds);
      return HttpResponse.json(goalView(db, goal));
    }),
  ),
  http.delete(
    `${API}/goals/:goalId`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      db.goals = db.goals.filter((g) => g.id !== params.goalId);
      // Apagar o objetivo só solta o vínculo das trilhas.
      for (const track of db.studyTracks) {
        if (track.goalId === params.goalId) track.goalId = null;
      }
      for (const dream of db.dreams) {
        if (dream.goalId === params.goalId) dream.goalId = null;
      }
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.put(
    `${API}/goals/:goalId/progress`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const goal = db.goals.find((g) => g.id === params.goalId);
      if (!goal) return notFound();
      const { value } = (await request.json()) as { value: number };
      if (goal.metric) goal.metric.current = value;
      else goal.progress = Math.min(100, value);
      return HttpResponse.json(goalView(db, goal));
    }),
  ),
  http.post(
    `${API}/goals/:goalId/milestones`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const goal = db.goals.find((g) => g.id === params.goalId);
      if (!goal) return notFound();
      const { title } = (await request.json()) as { title: string };
      goal.milestones.push({
        id: crypto.randomUUID(),
        title,
        done: false,
        dueDate: null,
        completedAt: null,
        position: goal.milestones.length,
      });
      return HttpResponse.json(goalView(db, goal), { status: 201 });
    }),
  ),
  http.delete(
    `${API}/goals/:goalId/milestones/:milestoneId`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const goal = db.goals.find((g) => g.id === params.goalId);
      if (!goal) return notFound();
      goal.milestones = goal.milestones.filter((m) => m.id !== params.milestoneId);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- estudos ------------------------------------------------------------------------------
  http.get(
    `${API}/studies/summary`,
    guarded(({ request }: { request: Request }) =>
      HttpResponse.json(studySummary(db, dateParam(request))),
    ),
  ),
  http.get(
    `${API}/studies/tracks`,
    guarded(({ request }: { request: Request }) =>
      HttpResponse.json(db.studyTracks.map((t) => studyTrackView(db, t, dateParam(request)))),
    ),
  ),
  http.post(
    `${API}/studies/tracks`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = trackBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (db.studyTracks.length >= STUDY_LIMITS.tracks) {
        return error(400, 'LIMIT', `O limite é de ${STUDY_LIMITS.tracks} trilhas.`);
      }
      const fields = trackFields(parsed.data, 'jade');
      if (!fields) return notFound();
      const created = { ...fields, id: newId('study'), createdAt: new Date().toISOString() };
      db.studyTracks.push(created);
      return HttpResponse.json(studyTrackView(db, created, toDateKey(new Date())), { status: 201 });
    }),
  ),
  http.put(
    `${API}/studies/tracks/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = trackBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const track = db.studyTracks.find((t) => t.id === params.id);
      const fields = track && trackFields(parsed.data, track.color);
      if (!track || !fields) return notFound();
      Object.assign(track, fields);
      return HttpResponse.json(studyTrackView(db, track, toDateKey(new Date())));
    }),
  ),
  http.delete(
    `${API}/studies/tracks/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      if (!db.studyTracks.some((t) => t.id === params.id)) return notFound();
      db.studyTracks = db.studyTracks.filter((t) => t.id !== params.id);
      db.studyTopics = db.studyTopics.filter((t) => t.trackId !== params.id);
      // As sessões ficam: o tempo estudado continua valendo.
      for (const session of db.studySessions) {
        if (session.trackId === params.id) Object.assign(session, { trackId: null, topicId: null });
      }
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    `${API}/studies/topics`,
    guarded(({ request }: { request: Request }) => {
      const trackId = new URL(request.url).searchParams.get('trackId');
      return HttpResponse.json(db.studyTopics.filter((t) => !trackId || t.trackId === trackId));
    }),
  ),
  http.post(
    `${API}/studies/tracks/:trackId/topics`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = topicBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const trackId = String(params.trackId);
      if (!db.studyTracks.some((t) => t.id === trackId)) return notFound();
      if (db.studyTopics.filter((t) => t.trackId === trackId).length >= STUDY_LIMITS.topicsPerTrack) {
        return error(400, 'LIMIT', `O limite é de ${STUDY_LIMITS.topicsPerTrack} tópicos por trilha.`);
      }
      const created = {
        ...topicFields(parsed.data, null),
        id: newId('topic'),
        trackId,
        createdAt: new Date().toISOString(),
      };
      db.studyTopics.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/studies/topics/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = topicBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const topic = db.studyTopics.find((t) => t.id === params.id);
      if (!topic) return notFound();
      Object.assign(topic, topicFields(parsed.data, topic.completedAt));
      return HttpResponse.json(topic);
    }),
  ),
  http.delete(
    `${API}/studies/topics/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      if (!db.studyTopics.some((t) => t.id === params.id)) return notFound();
      db.studyTopics = db.studyTopics.filter((t) => t.id !== params.id);
      for (const session of db.studySessions) {
        if (session.topicId === params.id) session.topicId = null;
      }
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    `${API}/studies/sessions`,
    guarded(({ request }: { request: Request }) => {
      const query = new URL(request.url).searchParams;
      const from = query.get('from') ?? '';
      const to = query.get('to') ?? '9999';
      return HttpResponse.json(studySessionsBetween(db, from, to));
    }),
  ),
  http.post(
    `${API}/studies/sessions`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = sessionBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const result = sessionFields(parsed.data);
      if (!result.fields) return result.error;
      const created = {
        ...result.fields,
        id: newId('study-session'),
        createdAt: new Date().toISOString(),
      };
      db.studySessions.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/studies/sessions/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = sessionBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const session = db.studySessions.find((s) => s.id === params.id);
      if (!session) return notFound();
      const result = sessionFields(parsed.data);
      if (!result.fields) return result.error;
      Object.assign(session, result.fields);
      return HttpResponse.json(session);
    }),
  ),
  http.delete(
    `${API}/studies/sessions/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      if (!db.studySessions.some((s) => s.id === params.id)) return notFound();
      db.studySessions = db.studySessions.filter((s) => s.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- finance ------------------------------------------------------------------------------
  http.get(
    `${API}/finance/overview`,
    guarded(({ request }: { request: Request }) => {
      const month = new URL(request.url).searchParams.get('month') ?? format(new Date(), 'yyyy-MM');
      return HttpResponse.json(financeOverview(db, month));
    }),
  ),
  http.get(`${API}/finance/accounts`, guarded(() => HttpResponse.json(accountBalances(db)))),
  http.get(`${API}/finance/categories`, guarded(() => HttpResponse.json(db.categories))),
  http.get(
    `${API}/finance/transactions`,
    guarded(({ request }: { request: Request }) => {
      const month = new URL(request.url).searchParams.get('month');
      const list = db.transactions
        .filter((t) => !month || t.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
      return HttpResponse.json(list);
    }),
  ),
  http.post(
    `${API}/finance/transactions`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createTransactionInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const input = parsed.data;
      const accountIds = new Set(db.accounts.map((a) => a.id));
      if (!accountIds.has(input.accountId) || (input.toAccountId && !accountIds.has(input.toAccountId)))
        return error(400, 'VALIDATION', 'Conta inválida.');
      const created = {
        id: newId('tx'),
        type: input.type,
        description: input.description,
        amountCents: input.amountCents,
        date: input.date,
        categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
        accountId: input.accountId,
        toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
        note: input.note ?? null,
        createdAt: new Date().toISOString(),
      };
      db.transactions.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/finance/budgets`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = upsertBudgetInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      db.budgets = db.budgets.filter(
        (b) => !(b.categoryId === parsed.data.categoryId && b.month === parsed.data.month),
      );
      db.budgets.push(parsed.data);
      return HttpResponse.json(financeOverview(db, parsed.data.month));
    }),
  ),

  // ---- agenda & events ----------------------------------------------------------------------
  http.get(
    `${API}/agenda`,
    guarded(({ request }: { request: Request }) => {
      const params = new URL(request.url).searchParams;
      const from = params.get('from');
      const to = params.get('to');
      if (!from || !to) return error(400, 'VALIDATION', 'Informe o período.');
      // As aulas de inglês de exemplo vêm como eventos do Google, só para ver (como na API real).
      const items = [...agendaItems(db, from, to), ...englishAgendaItems(from, to)];
      return HttpResponse.json(items.sort((x, y) => x.start.localeCompare(y.start)));
    }),
  ),
  http.post(
    `${API}/events`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createEventInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const input = parsed.data;
      const event: CalendarEvent = {
        id: newId('ev'),
        title: input.title,
        description: input.description ?? null,
        areaId: input.areaId ?? null,
        goalId: input.goalId ?? null,
        start: input.start,
        end: input.end,
        allDay: input.allDay ?? false,
        location: input.location ?? null,
        recurrence: input.recurrence ?? null,
        reminderMinutes: input.reminderMinutes ?? null,
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      };
      db.events.push(event);
      return HttpResponse.json(event, { status: 201 });
    }),
  ),
  http.patch(
    `${API}/events/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = updateEventInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const event = db.events.find((e) => e.id === params.id);
      if (!event) return notFound();
      const { start, end, ...rest } = parsed.data;
      Object.assign(event, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));
      // A series keeps its first day; editing an occurrence changes the time of day for all of them.
      const keepDay = (base: string, source: string) => {
        const result = new Date(event.recurrence ? base : source);
        if (event.recurrence) {
          const time = new Date(source);
          result.setHours(time.getHours(), time.getMinutes(), 0, 0);
        }
        return result.toISOString();
      };
      if (start) event.start = keepDay(event.start, start);
      if (end) event.end = keepDay(event.end, end);
      return HttpResponse.json(event);
    }),
  ),
  http.delete(
    `${API}/events/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const before = db.events.length;
      db.events = db.events.filter((e) => e.id !== params.id);
      return db.events.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- dev space: habilidades ---------------------------------------------------------------
  http.get(`${API}/dev/skills`, guarded(() => HttpResponse.json(db.devSkills))),
  http.post(
    `${API}/dev/skills`,
    guarded(async ({ request }: Ctx) => {
      const parsed = skillBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const key = parsed.data.catalogKey;
      if (key && db.devSkills.some((s) => s.catalogKey === key)) {
        return error(409, 'DUPLICATE', 'Esta habilidade já está no seu mapa.');
      }
      if (db.devSkills.length >= DEV_LIMITS.skills) {
        return error(409, 'LIMIT', `O mapa comporta até ${DEV_LIMITS.skills} habilidades.`);
      }
      const created = {
        id: newId('skill'),
        createdAt: new Date().toISOString(),
        ...skillFields(parsed.data, null),
      };
      db.devSkills.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/dev/skills/:id`,
    guarded(async ({ request, params }: Ctx) => {
      const skill = db.devSkills.find((s) => s.id === params.id);
      if (!skill) return notFound();
      const parsed = skillBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const key = parsed.data.catalogKey;
      if (key && db.devSkills.some((s) => s !== skill && s.catalogKey === key)) {
        return error(409, 'DUPLICATE', 'Esta habilidade já está no seu mapa.');
      }
      Object.assign(skill, skillFields(parsed.data, skill.knownAt));
      return HttpResponse.json(skill);
    }),
  ),
  http.delete(
    `${API}/dev/skills/:id`,
    guarded(({ params }: Ctx) => {
      const before = db.devSkills.length;
      db.devSkills = db.devSkills.filter((s) => s.id !== params.id);
      return db.devSkills.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- dev space: diário de bugs ------------------------------------------------------------
  http.get(
    `${API}/dev/bugs`,
    guarded(() =>
      HttpResponse.json([...db.devBugs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    ),
  ),
  http.post(
    `${API}/dev/bugs`,
    guarded(async ({ request }: Ctx) => {
      const parsed = bugBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (!knownProject(parsed.data.projectId)) return notFound();
      if (db.devBugs.length >= DEV_LIMITS.bugs) {
        return error(409, 'LIMIT', `O diário comporta até ${DEV_LIMITS.bugs} bugs.`);
      }
      const now = new Date().toISOString();
      const { projectId = null, solvedOn = null } = parsed.data;
      const created = {
        ...parsed.data,
        id: newId('bug'),
        projectId,
        solvedOn,
        createdAt: now,
        updatedAt: now,
      };
      db.devBugs.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/dev/bugs/:id`,
    guarded(async ({ request, params }: Ctx) => {
      const bug = db.devBugs.find((b) => b.id === params.id);
      if (!bug) return notFound();
      const parsed = bugBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (!knownProject(parsed.data.projectId)) return notFound();
      const { projectId = null, solvedOn = null } = parsed.data;
      Object.assign(bug, parsed.data, { projectId, solvedOn, updatedAt: new Date().toISOString() });
      return HttpResponse.json(bug);
    }),
  ),
  http.delete(
    `${API}/dev/bugs/:id`,
    guarded(({ params }: Ctx) => {
      const before = db.devBugs.length;
      db.devBugs = db.devBugs.filter((b) => b.id !== params.id);
      return db.devBugs.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- dev space: ideias --------------------------------------------------------------------
  http.get(`${API}/dev/ideas`, guarded(() => HttpResponse.json(db.devIdeas))),
  http.post(
    `${API}/dev/ideas`,
    guarded(async ({ request }: Ctx) => {
      const parsed = ideaBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (!knownProject(parsed.data.projectId)) return notFound();
      if (db.devIdeas.length >= DEV_LIMITS.ideas) {
        return error(409, 'LIMIT', `Cabem até ${DEV_LIMITS.ideas} ideias.`);
      }
      const { projectId = null } = parsed.data;
      const created = {
        ...parsed.data,
        id: newId('idea'),
        projectId,
        createdAt: new Date().toISOString(),
      };
      db.devIdeas.unshift(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/dev/ideas/:id`,
    guarded(async ({ request, params }: Ctx) => {
      const idea = db.devIdeas.find((i) => i.id === params.id);
      if (!idea) return notFound();
      const parsed = ideaBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (!knownProject(parsed.data.projectId)) return notFound();
      const { projectId = null } = parsed.data;
      Object.assign(idea, parsed.data, { projectId });
      return HttpResponse.json(idea);
    }),
  ),
  http.delete(
    `${API}/dev/ideas/:id`,
    guarded(({ params }: Ctx) => {
      const before = db.devIdeas.length;
      db.devIdeas = db.devIdeas.filter((i) => i.id !== params.id);
      return db.devIdeas.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- dev space: vagas ---------------------------------------------------------------------
  http.get(`${API}/dev/jobs`, guarded(() => HttpResponse.json(db.devJobs))),
  http.post(
    `${API}/dev/jobs`,
    guarded(async ({ request }: Ctx) => {
      const parsed = jobBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (db.devJobs.length >= DEV_LIMITS.jobs) {
        return error(409, 'LIMIT', `O quadro comporta até ${DEV_LIMITS.jobs} vagas.`);
      }
      const now = new Date().toISOString();
      const { link = null, appliedOn = null } = parsed.data;
      const created = {
        ...parsed.data,
        id: newId('job'),
        link,
        appliedOn,
        createdAt: now,
        updatedAt: now,
      };
      db.devJobs.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
  ),
  http.put(
    `${API}/dev/jobs/:id`,
    guarded(async ({ request, params }: Ctx) => {
      const job = db.devJobs.find((j) => j.id === params.id);
      if (!job) return notFound();
      const parsed = jobBody.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const { link = null, appliedOn = null } = parsed.data;
      Object.assign(job, parsed.data, { link, appliedOn, updatedAt: new Date().toISOString() });
      return HttpResponse.json(job);
    }),
  ),
  http.delete(
    `${API}/dev/jobs/:id`,
    guarded(({ params }: Ctx) => {
      const before = db.devJobs.length;
      db.devJobs = db.devJobs.filter((j) => j.id !== params.id);
      return db.devJobs.length === before ? notFound() : new HttpResponse(null, { status: 204 });
    }),
  ),

  // ---- projects -----------------------------------------------------------------------------
  http.get(
    `${API}/projects`,
    guarded(() => HttpResponse.json(db.projects.map((p) => projectView(db, p)))),
  ),
  http.get(
    `${API}/projects/:id`,
    guarded(({ params }: { params: Record<string, unknown> }) => {
      const project = db.projects.find((p) => p.id === params.id);
      return project ? HttpResponse.json(projectView(db, project)) : notFound();
    }),
  ),
  http.post(
    `${API}/projects`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createProjectInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const input = parsed.data;
      const project: ProjectRecord = {
        id: newId('proj'),
        name: input.name,
        description: input.description ?? null,
        areaId: input.areaId ?? null,
        goalId: input.goalId ?? null,
        status: 'active',
        dueDate: input.dueDate ?? null,
        siteUrl: input.siteUrl ?? null,
        repositoryUrl: input.repositoryUrl ?? null,
        createdAt: new Date().toISOString(),
      };
      db.projects.push(project);
      return HttpResponse.json(projectView(db, project), { status: 201 });
    }),
  ),
  http.patch(
    `${API}/projects/:id`,
    guarded(async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const parsed = updateProjectInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const project = db.projects.find((p) => p.id === params.id);
      if (!project) return notFound();
      Object.assign(project, Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)));
      return HttpResponse.json(projectView(db, project));
    }),
  ),

  // ---- quick capture ------------------------------------------------------------------------
  http.post(
    `${API}/capture`,
    guarded(async ({ request }: { request: Request }) => {
      const parsed = createCaptureInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const { kind, text } = parsed.data;
      if (kind === 'task') {
        const now = new Date().toISOString();
        const task: Task = taskWithBoardStatus(
          {
            id: newId('task'),
            title: text,
            description: null,
            status: 'todo',
            priority: 'none',
            areaId: null,
            projectId: null,
            goalId: null,
            boardId: db.board.id,
            columnId: 'col-todo',
            position: Date.now(),
            dueDate: null,
            scheduledStart: null,
            estimateMinutes: null,
            spentMinutes: 0,
            tags: [],
            checklist: [],
            recurrence: null,
            notes: null,
            completedAt: null,
            createdAt: now,
            updatedAt: now,
          },
          'col-todo',
        );
        db.tasks.push(task);
        return HttpResponse.json({ destination: 'task', taskId: task.id }, { status: 201 });
      }
      const item = {
        id: newId('inbox'),
        kind,
        text,
        createdAt: new Date().toISOString(),
        processedAt: null,
      };
      db.inbox.push(item);
      return HttpResponse.json({ destination: 'inbox', item }, { status: 201 });
    }),
  ),
  http.get(
    `${API}/inbox`,
    guarded(() => HttpResponse.json(db.inbox.filter((i) => !i.processedAt))),
  ),
];
