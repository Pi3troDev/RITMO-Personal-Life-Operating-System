import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { matchSpringRoute, type GatewayContext } from './spring-gateway';

type Call = GatewayContext['call'];

function run(
  method: string,
  path: string,
  call: Call,
  extra: Partial<Pick<GatewayContext, 'query' | 'body'>> = {},
) {
  const route = matchSpringRoute(method, path);
  if (!route) throw new Error(`sem tradução para ${method} ${path}`);
  return route.handler({ call, ...extra }, route.params);
}

const profile = {
  id: 'u1',
  email: 'ana@example.com',
  name: 'Ana',
  createdAt: '2026-12-01T10:00:00Z',
  settings: { timezone: 'America/Sao_Paulo', weekStartsOn: 3, dailyCapacityMinutes: 360 },
};

function task(overrides: Record<string, unknown> = {}) {
  return {
    id: 't1',
    title: 'Estudar',
    status: 'todo',
    dueDate: null,
    scheduledStart: null,
    columnId: 'c-todo',
    position: 1000,
    description: null,
    notes: null,
    ...overrides,
  };
}

describe('spring gateway', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  it('does not translate routes the Spring API handles natively', () => {
    expect(matchSpringRoute('POST', '/auth/logout')).toBeNull();
    expect(matchSpringRoute('GET', '/habits')).toBeNull();
  });

  it('login fetches the profile with the NEW token and maps it to the screen user', async () => {
    const call = vi.fn<Call>(async (_method, path) =>
      path === '/auth/login' ? { accessToken: 'tok-1' } : profile,
    );

    const session = await run('POST', '/auth/login', call, { body: { email: 'a', password: 'b' } });

    expect(call).toHaveBeenCalledWith('POST', '/auth/login', { body: { email: 'a', password: 'b' } });
    expect(call).toHaveBeenCalledWith('GET', '/users/me', { token: 'tok-1' });
    expect(session).toEqual({
      accessToken: 'tok-1',
      user: {
        id: 'u1',
        name: 'Ana',
        email: 'ana@example.com',
        timezone: 'America/Sao_Paulo',
        weekStartsOn: 1, // a tela só conhece domingo (0) e segunda (1)
        dailyCapacityMinutes: 360,
        createdAt: '2026-12-01T10:00:00Z',
      },
    });
  });

  it('password change goes to the auth endpoint', async () => {
    const call = vi.fn<Call>(async () => undefined);
    await run('POST', '/me/password', call, { body: { currentPassword: 'a', newPassword: 'b' } });
    expect(call).toHaveBeenCalledWith('POST', '/auth/change-password', {
      body: { currentPassword: 'a', newPassword: 'b' },
    });
  });

  it('areas come back as not archived', async () => {
    const call = vi.fn<Call>(async () => [{ id: 'a1', name: 'Trabalho', color: 'trabalho', icon: 'x', position: 0 }]);
    const areas = (await run('GET', '/areas', call)) as Array<{ archived: boolean }>;
    expect(areas[0]?.archived).toBe(false);
  });

  it('board columns carry their board id', async () => {
    const call = vi.fn<Call>(async () => ({
      id: 'b1',
      name: 'Meu quadro',
      columns: [{ id: 'c1', name: 'A fazer', statusCategory: 'todo', position: 1 }],
    }));
    const board = (await run('GET', '/boards/default', call)) as {
      isDefault: boolean;
      columns: Array<{ boardId: string }>;
    };
    expect(board.isDefault).toBe(true);
    expect(board.columns[0]?.boardId).toBe('b1');
  });

  describe('task views', () => {
    const tasks = [
      task({ id: 'overdue', dueDate: '2026-12-01' }),
      task({ id: 'today', dueDate: '2026-12-11' }),
      task({ id: 'later', dueDate: '2026-12-20' }),
      task({ id: 'finished', status: 'done', dueDate: '2026-12-11' }),
      task({ id: 'nodate' }),
    ];
    const call = vi.fn<Call>(async () => ({ items: tasks, totalPages: 1 }));

    const ids = async (query: Record<string, string>) =>
      ((await run('GET', '/tasks', call, { query })) as Array<{ id: string }>).map((t) => t.id);

    it('all returns everything, with the missing screen fields filled in', async () => {
      const all = (await run('GET', '/tasks', call, { query: { view: 'all' } })) as Array<
        Record<string, unknown>
      >;
      expect(all).toHaveLength(5);
      expect(all[0]).toMatchObject({ projectId: null, goalId: null, checklist: [], recurrence: null });
    });

    it('filters by view', async () => {
      expect(await ids({ view: 'overdue' })).toEqual(['overdue']);
      expect(await ids({ view: 'today' })).toEqual(['today']);
      expect(await ids({ view: 'upcoming' })).toEqual(['later']);
      expect(await ids({ view: 'done' })).toEqual(['finished']);
    });

    it('filters by text', async () => {
      expect(await ids({ view: 'all', q: 'ESTUD' })).toHaveLength(5);
      expect(await ids({ view: 'all', q: 'inexistente' })).toEqual([]);
    });
  });

  it('reads every page of tasks', async () => {
    const call = vi.fn<Call>(async (_m, _p, options) => {
      const page = Number(options?.query?.page);
      return { items: [task({ id: `t${page}` })], totalPages: 3 };
    });

    const result = (await run('GET', '/tasks', call, { query: { view: 'all' } })) as unknown[];

    expect(result).toHaveLength(3);
    expect(call).toHaveBeenCalledTimes(3);
  });

  it('create drops fields the API does not accept yet', async () => {
    const call = vi.fn<Call>(async () => task());
    await run('POST', '/tasks', call, {
      body: { title: 'Nova', priority: 'high', projectId: 'p1', goalId: 'g1', checklist: [{ title: 'x' }], recurrence: 'FREQ=DAILY' },
    });
    expect(call).toHaveBeenCalledWith('POST', '/tasks', { body: { title: 'Nova', priority: 'high' } });
  });

  it('moving by status finds the first column of that category and calls the move endpoint', async () => {
    const call = vi.fn<Call>(async (method, path) => {
      if (path === '/boards/default') {
        return {
          id: 'b1',
          name: 'q',
          columns: [
            { id: 'c-todo', name: 'A fazer', statusCategory: 'todo', position: 1 },
            { id: 'c-done', name: 'Concluído', statusCategory: 'done', position: 2 },
          ],
        };
      }
      if (method === 'GET') return task();
      return task({ status: 'done', columnId: 'c-done' });
    });

    const moved = (await run('PATCH', '/tasks/t1', call, { body: { status: 'done' } })) as { status: string };

    expect(call).toHaveBeenCalledWith('PATCH', '/tasks/t1/move', {
      body: { columnId: 'c-done', position: undefined },
    });
    expect(call).not.toHaveBeenCalledWith('PUT', expect.anything(), expect.anything());
    expect(moved.status).toBe('done');
  });

  it('editing merges with the current task and uses PUT', async () => {
    const call = vi.fn<Call>(async (method) => task({ title: method === 'GET' ? 'Estudar' : 'Estudar mais' }));

    await run('PATCH', '/tasks/t1', call, { body: { title: 'Estudar mais', priority: 'urgent' } });

    const put = call.mock.calls.find(([method]) => method === 'PUT');
    expect(put?.[1]).toBe('/tasks/t1');
    expect(put?.[2]?.body).toMatchObject({ title: 'Estudar mais', priority: 'urgent', description: null });
    expect(call.mock.calls.some(([, path]) => String(path).endsWith('/move'))).toBe(false);
  });

  it('capturing a task creates a real task; other kinds say they are unavailable', async () => {
    const call = vi.fn<Call>(async () => task({ id: 'new' }));

    expect(await run('POST', '/capture', call, { body: { kind: 'task', text: 'Comprar pão' } })).toEqual({
      destination: 'task',
      taskId: 'new',
    });
    expect(call).toHaveBeenCalledWith('POST', '/tasks', { body: { title: 'Comprar pão' } });

    await expect(run('POST', '/capture', call, { body: { kind: 'idea', text: 'x' } })).rejects.toBeInstanceOf(
      ApiError,
    );
  });
});
