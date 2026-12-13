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

  it('keeps the project link when another field of the task is edited', async () => {
    const call = vi.fn<Call>(async () => task({ projectId: 'p1' }));

    const result = await run('PATCH', '/tasks/t1', call, { body: { title: 'Outro' } });

    expect(call).toHaveBeenCalledWith('PUT', '/tasks/t1', {
      body: expect.objectContaining({ title: 'Outro', projectId: 'p1' }),
    });
    expect(result).toMatchObject({ projectId: 'p1' });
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
    expect(call).toHaveBeenCalledWith('POST', '/tasks', {
      body: { title: 'Nova', priority: 'high', projectId: 'p1', goalId: 'g1' },
    });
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

  describe('events', () => {
    const springEvent = {
      id: 'e1',
      title: 'Reunião',
      description: 'pauta',
      areaId: null,
      start: '2030-03-05T12:00:00.000Z',
      end: '2030-03-05T13:00:00.000Z',
      allDay: false,
      location: 'Sala 1',
      recurrence: null,
      reminderMinutes: 15,
      status: 'scheduled',
      createdAt: '2030-03-01T10:00:00Z',
    };

    it('create drops goalId (not in the API yet) and gives it back empty', async () => {
      const call = vi.fn<Call>(async () => springEvent);

      const created = (await run('POST', '/events', call, {
        body: { title: 'Reunião', start: springEvent.start, end: springEvent.end, goalId: 'g1', areaId: undefined },
      })) as Record<string, unknown>;

      expect(call).toHaveBeenCalledWith('POST', '/events', {
        body: { title: 'Reunião', start: springEvent.start, end: springEvent.end },
      });
      expect(created.goalId).toBeNull();
    });

    it('edit merges with the current event and replaces it with PUT, keeping what was not sent', async () => {
      const call = vi.fn<Call>(async (method) =>
        method === 'GET' ? springEvent : { ...springEvent, title: 'Reunião 2', status: 'done' },
      );

      const updated = (await run('PATCH', '/events/e1', call, {
        body: { title: 'Reunião 2', status: 'done', location: undefined },
      })) as Record<string, unknown>;

      const put = call.mock.calls.find(([method]) => method === 'PUT');
      expect(put?.[1]).toBe('/events/e1');
      expect(put?.[2]?.body).toMatchObject({
        title: 'Reunião 2',
        status: 'done',
        location: 'Sala 1', // não foi enviado: continua como estava
        description: 'pauta',
        reminderMinutes: 15,
      });
      expect(put?.[2]?.body).not.toHaveProperty('id');
      expect(put?.[2]?.body).not.toHaveProperty('createdAt');
      expect(updated.goalId).toBeNull();
    });

    it('an explicit null clears a field', async () => {
      const call = vi.fn<Call>(async () => springEvent);

      await run('PATCH', '/events/e1', call, { body: { reminderMinutes: null } });

      const put = call.mock.calls.find(([method]) => method === 'PUT');
      expect(put?.[2]?.body).toMatchObject({ reminderMinutes: null });
    });

    it('editing one occurrence of a series changes the time for all and keeps the first day', async () => {
      const series = { ...springEvent, recurrence: 'FREQ=DAILY' };
      const call = vi.fn<Call>(async () => series);
      // Ocorrência de 10 dias depois, remarcada para outro horário.
      const moved = new Date(2030, 2, 15, 16, 45);

      await run('PATCH', '/events/e1', call, { body: { start: moved.toISOString() } });

      const put = call.mock.calls.find(([method]) => method === 'PUT');
      const sentStart = new Date((put?.[2]?.body as { start: string }).start);
      const originalStart = new Date(series.start);
      expect(sentStart.getHours()).toBe(16);
      expect(sentStart.getMinutes()).toBe(45);
      expect(sentStart.getDate()).toBe(originalStart.getDate()); // continua no primeiro dia da série
      expect(sentStart.getMonth()).toBe(originalStart.getMonth());
    });
  });

  it('editing a task does not wipe fields that were sent as undefined', async () => {
    const call = vi.fn<Call>(async () => task({ description: 'importante', priority: 'high' }));

    await run('PATCH', '/tasks/t1', call, { body: { title: 'Novo título', description: undefined } });

    const put = call.mock.calls.find(([method]) => method === 'PUT');
    expect(put?.[2]?.body).toMatchObject({ title: 'Novo título', description: 'importante', priority: 'high' });
  });
});

describe('projects', () => {
  const current = {
    id: 'p1',
    name: 'RITMO',
    description: 'd',
    areaId: null,
    status: 'active',
    dueDate: null,
    siteUrl: 'https://ritmo.dev',
    repositoryUrl: null,
    progress: 0,
  };

  it('fills the missing goal field', async () => {
    const call = vi.fn<Call>(async () => [current]);

    expect(await run('GET', '/projects', call)).toEqual([{ ...current, goalId: null }]);
  });

  it('create sends only what the API accepts, never a status', async () => {
    const call = vi.fn<Call>(async () => current);

    await run('POST', '/projects', call, { body: { name: 'RITMO', goalId: 'g', status: 'paused' } });

    expect(call).toHaveBeenCalledWith('POST', '/projects', { body: { name: 'RITMO' } });
  });

  it('a partial edit keeps the other fields, because the API replaces the whole project', async () => {
    const call = vi.fn<Call>(async () => current);

    await run('PATCH', '/projects/p1', call, { body: { status: 'paused' } });

    expect(call).toHaveBeenLastCalledWith('PUT', '/projects/p1', {
      body: {
        name: 'RITMO',
        description: 'd',
        areaId: null,
        status: 'paused',
        dueDate: null,
        siteUrl: 'https://ritmo.dev',
        repositoryUrl: null,
      },
    });
  });

  it('clearing a link sends null, which the API understands as "remove"', async () => {
    const call = vi.fn<Call>(async () => current);

    await run('PATCH', '/projects/p1', call, { body: { siteUrl: null } });

    expect(call).toHaveBeenLastCalledWith('PUT', '/projects/p1', {
      body: expect.objectContaining({ siteUrl: null }),
    });
  });

  it('the logo route is not translated: it goes straight to the API', () => {
    expect(matchSpringRoute('PUT', '/projects/p1/logo')).toBeNull();
    expect(matchSpringRoute('DELETE', '/projects/p1')).toBeNull();
  });
});
