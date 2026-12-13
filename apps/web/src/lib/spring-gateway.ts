/**
 * Camada anticorrupção entre o front e a API Spring (padrão Adapter).
 *
 * As telas foram construídas contra um contrato anterior (`/me`, `view=today`, `PATCH /tasks/:id`...).
 * A API Spring tem um contrato próprio e mais enxuto (veja `/swagger-ui.html`). Em vez de espalhar
 * `if`s pelas telas, TODA a tradução vive aqui: a tela chama a rota antiga, este arquivo converte
 * para as chamadas reais e devolve os dados no formato que a tela espera.
 *
 * Só é usado fora do modo demonstração. Rotas sem tradução seguem direto para a API.
 * O resultado ainda passa pelo schema Zod da tela, então um erro de tradução aparece na hora.
 */
import { format } from 'date-fns';
import { ApiError } from './api-error';

type QueryValue = string | number | boolean | null | undefined;

/** O que um tradutor recebe: como chamar a API real e o que a tela pediu. */
export interface GatewayContext {
  call: (
    method: string,
    path: string,
    options?: { query?: Record<string, QueryValue>; body?: unknown; token?: string },
  ) => Promise<unknown>;
  query?: Record<string, QueryValue>;
  body?: unknown;
}

type Handler = (ctx: GatewayContext, params: string[]) => Promise<unknown>;

// ───────────────────────────── formatos da API Spring ─────────────────────────────

interface SpringProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  settings: { timezone: string; weekStartsOn: number; dailyCapacityMinutes: number };
}

interface SpringAuth {
  accessToken: string;
}

interface SpringArea {
  id: string;
  name: string;
  color: string;
  icon: string;
  position: number;
}

interface SpringColumn {
  id: string;
  name: string;
  statusCategory: string;
  position: number;
}

interface SpringBoard {
  id: string;
  name: string;
  columns: SpringColumn[];
}

interface SpringTask {
  id: string;
  status: string;
  dueDate: string | null;
  scheduledStart: string | null;
  title: string;
  description: string | null;
  notes: string | null;
  position: number;
  columnId: string;
  projectId?: string | null;
  goalId?: string | null;
}

interface SpringPage<T> {
  items: T[];
  totalPages: number;
}

// ───────────────────────────── conversões ─────────────────────────────

function toUser(profile: SpringProfile) {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    timezone: profile.settings.timezone,
    // A tela só conhece domingo (0) e segunda (1).
    weekStartsOn: profile.settings.weekStartsOn === 0 ? 0 : 1,
    dailyCapacityMinutes: profile.settings.dailyCapacityMinutes,
    createdAt: profile.createdAt,
  };
}

/** Campos que a tela conhece mas a API ainda não tem entram vazios, de forma explícita. */
function toTask(task: SpringTask) {
  return { ...task, projectId: task.projectId ?? null, goalId: task.goalId ?? null, checklist: [], recurrence: null };
}

async function fetchProfile(ctx: GatewayContext, token?: string) {
  return (await ctx.call('GET', '/users/me', { token })) as SpringProfile;
}

async function fetchBoard(ctx: GatewayContext) {
  return (await ctx.call('GET', '/boards/default')) as SpringBoard;
}

/** Busca todas as páginas (limite de segurança: 20 páginas de 100 tarefas). */
async function fetchAllTasks(
  ctx: GatewayContext,
  areaId?: QueryValue,
  projectId?: QueryValue,
): Promise<SpringTask[]> {
  const all: SpringTask[] = [];
  for (let page = 0; page < 20; page += 1) {
    const result = (await ctx.call('GET', '/tasks', {
      query: { size: 100, page, areaId, projectId },
    })) as SpringPage<SpringTask>;
    all.push(...result.items);
    if (page + 1 >= result.totalPages) break;
  }
  return all;
}

function matchesView(task: SpringTask, view: QueryValue): boolean {
  const today = format(new Date(), 'yyyy-MM-dd');
  const open = task.status !== 'done';
  const scheduledDay = task.scheduledStart ? format(new Date(task.scheduledStart), 'yyyy-MM-dd') : null;
  switch (view) {
    case 'done':
      return !open;
    case 'today':
      return open && (task.dueDate === today || scheduledDay === today);
    case 'upcoming':
      return open && task.dueDate !== null && task.dueDate > today;
    case 'overdue':
      return open && task.dueDate !== null && task.dueDate < today;
    default:
      return true;
  }
}

/** Remove o que a API ainda não aceita (ela rejeita campos desconhecidos de propósito). */
function pickSupported(input: Record<string, unknown>): Record<string, unknown> {
  const allowed = [
    'title',
    'description',
    'columnId',
    'areaId',
    'projectId',
    'goalId',
    'priority',
    'dueDate',
    'scheduledStart',
    'estimateMinutes',
    'tags',
    'notes',
  ];
  return pickDefined(input, allowed);
}

/** Só as chaves permitidas e com valor. `undefined` não entra: um campo ausente não pode apagar o atual. */
function pickDefined(input: Record<string, unknown>, allowed: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([key, value]) => allowed.includes(key) && value !== undefined),
  );
}

interface SpringEvent {
  id: string;
  recurrence: string | null;
  start: string;
  end: string;
}

const EVENT_FIELDS = [
  'title',
  'description',
  'areaId',
  'start',
  'end',
  'allDay',
  'location',
  'recurrence',
  'reminderMinutes',
] as const;

/** A tela conhece `goalId` (metas ainda não existem na API): devolve vazio de forma explícita. */
function toEvent(event: SpringEvent) {
  return { ...event, goalId: null };
}

/**
 * Em uma série, editar uma ocorrência muda o HORÁRIO de todas, mas a série mantém o primeiro dia.
 * (Mesma regra do modo demonstração.)
 */
function keepSeriesDay(currentIso: string, incomingIso: string): string {
  const result = new Date(currentIso);
  const time = new Date(incomingIso);
  result.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return result.toISOString();
}

const PROJECT_FIELDS = [
  'name',
  'description',
  'areaId',
  'status',
  'dueDate',
  'siteUrl',
  'repositoryUrl',
] as const;

/** Metas ainda não existem na API: `goalId` volta vazio de forma explícita. */
function toProject(project: Record<string, unknown>) {
  return { ...project, goalId: null };
}

// ───────────────────────────── rotas traduzidas ─────────────────────────────

const authSession = (path: string): Handler => async (ctx) => {
  const auth = (await ctx.call('POST', path, { body: ctx.body })) as SpringAuth;
  // O token novo ainda não está guardado: passamos ele explicitamente nesta chamada.
  const profile = await fetchProfile(ctx, auth.accessToken);
  return { accessToken: auth.accessToken, user: toUser(profile) };
};

const routes: Array<{ method: string; pattern: RegExp; handler: Handler }> = [
  { method: 'POST', pattern: /^\/auth\/login$/, handler: authSession('/auth/login') },
  { method: 'POST', pattern: /^\/auth\/register$/, handler: authSession('/auth/register') },
  { method: 'POST', pattern: /^\/auth\/refresh$/, handler: authSession('/auth/refresh') },

  {
    method: 'PATCH',
    pattern: /^\/me$/,
    handler: async (ctx) => {
      const profile = (await ctx.call('PATCH', '/users/me', { body: ctx.body })) as SpringProfile;
      return toUser(profile);
    },
  },
  {
    method: 'POST',
    pattern: /^\/me\/password$/,
    handler: (ctx) => ctx.call('POST', '/auth/change-password', { body: ctx.body }),
  },

  {
    method: 'GET',
    pattern: /^\/areas$/,
    handler: async (ctx) => {
      const areas = (await ctx.call('GET', '/areas')) as SpringArea[];
      return areas.map((area) => ({ ...area, archived: false }));
    },
  },

  {
    method: 'GET',
    pattern: /^\/boards\/default$/,
    handler: async (ctx) => {
      const board = await fetchBoard(ctx);
      return {
        ...board,
        isDefault: true,
        columns: board.columns.map((column) => ({ ...column, boardId: board.id })),
      };
    },
  },

  {
    method: 'GET',
    pattern: /^\/tasks$/,
    handler: async (ctx) => {
      const { view, areaId, projectId, q } = ctx.query ?? {};
      const search = typeof q === 'string' ? q.trim().toLowerCase() : '';
      const tasks = await fetchAllTasks(ctx, areaId, projectId);
      return tasks
        .filter((task) => matchesView(task, view))
        .filter((task) => !search || task.title.toLowerCase().includes(search))
        .map(toTask);
    },
  },
  {
    method: 'POST',
    pattern: /^\/tasks$/,
    handler: async (ctx) => {
      const input = (ctx.body ?? {}) as Record<string, unknown>;
      const created = (await ctx.call('POST', '/tasks', { body: pickSupported(input) })) as SpringTask;
      return toTask(created);
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/tasks\/([^/]+)$/,
    handler: async (ctx, [id]) => {
      const input = (ctx.body ?? {}) as Record<string, unknown>;

      // 1) Campos editáveis: a API substitui a tarefa inteira (PUT), então mesclamos com a atual.
      const edits = pickSupported(input);
      delete edits.columnId;
      let task = (await ctx.call('GET', `/tasks/${id}`)) as Record<string, unknown> & SpringTask;
      if (Object.keys(edits).length > 0) {
        const merged = { ...task, ...edits } as Record<string, unknown>;
        const { title, description, areaId, projectId, goalId, priority, dueDate, scheduledStart } = merged;
        const { estimateMinutes, tags, notes } = merged;
        task = (await ctx.call('PUT', `/tasks/${id}`, {
          body: {
            title,
            description,
            areaId,
            projectId,
            goalId,
            priority,
            dueDate,
            scheduledStart,
            estimateMinutes,
            tags,
            notes,
          },
        })) as typeof task;
      }

      // 2) Mover de coluna: por `columnId` ou pela categoria de status (primeira coluna dela).
      const wantsMove = input.columnId !== undefined || input.status !== undefined || input.position !== undefined;
      if (wantsMove) {
        let columnId = input.columnId as string | undefined;
        if (!columnId && typeof input.status === 'string') {
          const board = await fetchBoard(ctx);
          columnId = board.columns.find((column) => column.statusCategory === input.status)?.id;
        }
        columnId ??= task.columnId;
        task = (await ctx.call('PATCH', `/tasks/${id}/move`, {
          body: { columnId, position: input.position },
        })) as typeof task;
      }
      return toTask(task);
    },
  },

  {
    method: 'POST',
    pattern: /^\/events$/,
    handler: async (ctx) => {
      const input = (ctx.body ?? {}) as Record<string, unknown>;
      const created = (await ctx.call('POST', '/events', {
        body: pickDefined(input, EVENT_FIELDS),
      })) as SpringEvent;
      return toEvent(created);
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/events\/([^/]+)$/,
    handler: async (ctx, [id]) => {
      const input = (ctx.body ?? {}) as Record<string, unknown>;
      // A API substitui o evento inteiro (PUT): mesclamos o que veio com o que já existe.
      const current = (await ctx.call('GET', `/events/${id}`)) as SpringEvent & Record<string, unknown>;
      const merged: Record<string, unknown> = {
        ...current,
        ...pickDefined(input, [...EVENT_FIELDS, 'status']),
      };
      if (merged.recurrence) {
        if (typeof input.start === 'string') merged.start = keepSeriesDay(current.start, input.start);
        if (typeof input.end === 'string') merged.end = keepSeriesDay(current.end, input.end);
      }
      const updated = (await ctx.call('PUT', `/events/${id}`, {
        body: pickDefined(merged, [...EVENT_FIELDS, 'status']),
      })) as SpringEvent;
      return toEvent(updated);
    },
  },

  {
    method: 'GET',
    pattern: /^\/projects$/,
    handler: async (ctx) => {
      const projects = (await ctx.call('GET', '/projects')) as Record<string, unknown>[];
      return projects.map(toProject);
    },
  },
  {
    method: 'GET',
    pattern: /^\/projects\/([^/]+)$/,
    handler: async (ctx, [id]) =>
      toProject((await ctx.call('GET', `/projects/${id}`)) as Record<string, unknown>),
  },
  {
    method: 'POST',
    pattern: /^\/projects$/,
    handler: async (ctx) => {
      const input = (ctx.body ?? {}) as Record<string, unknown>;
      // Um projeto novo sempre começa "ativo": a criação não aceita `status`.
      const body = pickDefined(input, PROJECT_FIELDS.filter((field) => field !== 'status'));
      return toProject((await ctx.call('POST', '/projects', { body })) as Record<string, unknown>);
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/projects\/([^/]+)$/,
    handler: async (ctx, [id]) => {
      // A API substitui o projeto inteiro (PUT): mesclamos o que mudou com o atual.
      const current = (await ctx.call('GET', `/projects/${id}`)) as Record<string, unknown>;
      const changes = pickDefined((ctx.body ?? {}) as Record<string, unknown>, PROJECT_FIELDS);
      const body = pickDefined({ ...current, ...changes }, PROJECT_FIELDS);
      return toProject((await ctx.call('PUT', `/projects/${id}`, { body })) as Record<string, unknown>);
    },
  },

  {
    method: 'POST',
    pattern: /^\/capture$/,
    handler: async (ctx) => {
      const { kind, text } = (ctx.body ?? {}) as { kind?: string; text?: string };
      if (kind !== 'task') {
        throw new ApiError(501, 'NOT_AVAILABLE', 'Este tipo de captura ainda não está disponível. Use "Tarefa".');
      }
      const created = (await ctx.call('POST', '/tasks', { body: { title: text } })) as SpringTask;
      return { destination: 'task', taskId: created.id };
    },
  },
];

/** Procura a tradução de uma rota. `null` = não há tradução; a chamada segue como está. */
export function matchSpringRoute(method: string, path: string): { handler: Handler; params: string[] } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (match) return { handler: route.handler, params: match.slice(1) };
  }
  return null;
}
