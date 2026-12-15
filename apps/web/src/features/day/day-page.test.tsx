// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { DayItem, DayOverview } from '@ritmo/shared';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DayPage } from './day-page';
import { QUOTES, quoteOfTheDay } from './quotes';
import { normalizeUrl } from './url';

const mocks = vi.hoisted(() => ({
  day: { data: undefined as unknown, isPending: false, isError: false, error: null, refetch: vi.fn() },
  shortcuts: { data: [] as unknown[] },
  bring: vi.fn(),
  addTask: vi.fn(),
  createShortcut: vi.fn(async () => ({ id: 's9' })),
  updateShortcut: vi.fn(async () => ({ id: 's1' })),
  removeShortcut: vi.fn(),
  saveLogo: vi.fn(async () => undefined),
}));

vi.mock('./api', () => ({
  useDay: () => mocks.day,
  useToggleDayItem: () => ({ mutate: vi.fn() }),
  useSetFocus: () => ({ mutate: vi.fn(), isPending: false }),
  useSaveReflection: () => ({ mutate: vi.fn(), isPending: false }),
  useBringToDay: () => ({ mutate: mocks.bring, isPending: false }),
  useAddTaskForDay: () => ({ mutate: mocks.addTask, isPending: false }),
  useShortcuts: () => mocks.shortcuts,
  useCreateShortcut: () => ({ mutateAsync: mocks.createShortcut, isPending: false }),
  useUpdateShortcut: () => ({ mutateAsync: mocks.updateShortcut, isPending: false }),
  useDeleteShortcut: () => ({ mutate: mocks.removeShortcut, isPending: false }),
  useSaveShortcutLogo: () => ({ mutateAsync: mocks.saveLogo, isPending: false }),
  useShortcutLogo: () => ({ data: undefined }),
  usePerformance: () => ({ data: undefined, isPending: true, isError: false }),
  usePostIts: () => ({ data: [] }),
  useCreatePostIt: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdatePostIt: () => ({ mutate: vi.fn(), isPending: false }),
  useDeletePostIt: () => ({ mutate: vi.fn() }),
}));
vi.mock('@/features/projects/api', async (original) => ({
  ...(await original()),
  useProjects: () => ({ data: [] }),
}));
vi.mock('@/features/projects/github-api', () => ({ useGitHubStatus: () => ({ data: undefined }) }));
vi.mock('@/features/dreams/api', () => ({ useDreamOfDay: () => ({ data: null }) }));
vi.mock('@/features/goals/api', () => ({ useGoals: () => ({ data: [] }) }));
vi.mock('@/features/studies/api', () => ({
  useStudySummary: () => ({ data: undefined }),
  useStudyTracks: () => ({ data: undefined }),
}));
vi.mock('@/features/habits/api', () => ({ useHabits: () => ({ data: [] }) }));
vi.mock('@/features/tasks/api', () => ({ useTasks: () => ({ data: [] }) }));
vi.mock('@/features/areas/api', () => ({ useAreaMap: () => new Map() }));
vi.mock('@/features/auth/api', () => ({ useSession: () => ({ data: { name: 'Ana Souza' } }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.shortcuts.data = [];
});

const banco = { id: 's1', title: 'Banco', url: 'https://banco.example', color: 'sky', logoUpdatedAt: null };

function item(title: string, extra: Partial<DayItem> = {}): DayItem {
  return {
    id: `task:${title}`,
    kind: 'task',
    refId: title,
    title,
    areaId: null,
    goalId: null,
    start: null,
    durationMinutes: null,
    status: 'pending',
    priority: 'none',
    isFocus: false,
    overdue: false,
    ...extra,
  };
}

function renderPage(items: DayItem[] = []) {
  const overview: DayOverview = {
    date: '2026-12-13',
    focusTaskIds: [],
    items,
    summary: {
      eventsCount: 0,
      tasksPending: items.length,
      tasksDone: 0,
      habitsScheduled: 0,
      habitsDone: 0,
      activeGoals: 0,
      plannedMinutes: 90,
      spentMinutes: 0,
      capacityMinutes: 360,
      completionRate: 0,
    },
    reflection: null,
  };
  mocks.day.data = overview;
  render(
    <MemoryRouter>
      <DayPage />
    </MemoryRouter>,
  );
}

describe('quoteOfTheDay', () => {
  it('has a different phrase for each of the 365 days of the year', () => {
    expect(new Set(QUOTES).size).toBe(365);
    const year = Array.from({ length: 365 }, (_, i) => quoteOfTheDay(new Date(2027, 0, 1 + i)));
    expect(new Set(year).size).toBe(365);
    expect(quoteOfTheDay(new Date(2027, 0, 1))).toBe(quoteOfTheDay(new Date(2028, 0, 1)));
  });
});

describe('normalizeUrl', () => {
  it('assumes https when there is no scheme', () => {
    expect(normalizeUrl(' github.com ')).toBe('https://github.com');
    expect(normalizeUrl('http://a.com')).toBe('http://a.com');
    expect(normalizeUrl('')).toBe('');
  });
});

describe('DayPage', () => {
  it('greets, shows the phrase of the day and only the metrics the API has', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ana');
    expect(screen.getByText(quoteOfTheDay(new Date()))).toBeInTheDocument();
    expect(screen.getByText('Planejado')).toBeInTheDocument();
    expect(screen.queryByText('Hábitos')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Como está seu dia?' })).toBeInTheDocument();
  });

  it('switches between today, week and month', async () => {
    renderPage();

    await userEvent.click(screen.getByRole('link', { name: /^Semana/ }));
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Período anterior' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: /^Hoje/ }));
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('counts in the ring only what can be completed', () => {
    renderPage([item('Uma'), item('Reunião', { id: 'event:r', kind: 'event' })]);

    expect(screen.getByText('0 de 1 tarefas')).toBeInTheDocument();
  });

  it('keeps overdue tasks apart and brings them to today', async () => {
    renderPage([item('Atrasada A', { overdue: true }), item('De hoje')]);

    await userEvent.click(screen.getByRole('button', { name: 'Trazer para hoje: Atrasada A' }));

    expect(mocks.bring).toHaveBeenCalledWith(['Atrasada A'], expect.anything());
    expect(screen.getAllByText('Atrasada A')).toHaveLength(1);
  });

  it('adds a task for today from the quick line', async () => {
    renderPage();

    await userEvent.type(screen.getByRole('textbox', { name: 'Nova tarefa para hoje' }), 'Ligar{Enter}');

    expect(mocks.addTask).toHaveBeenCalledWith('Ligar', expect.anything());
  });

  it('creates a shortcut and refuses an address that is not from the web', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Meu link' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome' }), 'Curso');
    await userEvent.type(screen.getByRole('textbox', { name: 'Endereço' }), 'ftp://x.com');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('http');
    expect(mocks.createShortcut).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByRole('textbox', { name: 'Endereço' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Endereço' }), 'curso.com');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mocks.createShortcut).toHaveBeenCalledWith({ title: 'Curso', url: 'https://curso.com', color: 'jade' });
    expect(mocks.saveLogo).not.toHaveBeenCalled();
  });

  it('opens the own links in a new tab without giving them access to the app', async () => {
    mocks.shortcuts.data = [banco];
    renderPage();

    const link = screen.getByRole('link', { name: /Banco/ });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('edits the name, color and logo of a shortcut', async () => {
    mocks.shortcuts.data = [banco];
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Editar atalho Banco' }));
    await userEvent.clear(screen.getByRole('textbox', { name: 'Nome' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome' }), 'Meu banco');
    await userEvent.click(screen.getByRole('radio', { name: 'Rosa' }));
    const file = new File(['x'], 'logo.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText(/^Logo/), file);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(mocks.updateShortcut).toHaveBeenCalledWith({
      id: 's1',
      title: 'Meu banco',
      url: 'https://banco.example',
      color: 'pink',
    });
    expect(mocks.saveLogo).toHaveBeenCalledWith({ id: 's1', file });
  });

  it('deletes a shortcut only after a second click', async () => {
    mocks.shortcuts.data = [banco];
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Editar atalho Banco' }));
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(mocks.removeShortcut).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar exclusão' }));
    expect(mocks.removeShortcut).toHaveBeenCalledWith('s1', expect.anything());
  });
});

describe('Hábitos no Meu Dia', () => {
  it('aparecem em um cartão próprio, fora da linha do tempo, e entram no anel', () => {
    renderPage([item('Ler', { id: 'habit:h1', kind: 'habit', status: 'done' }), item('Relatório')]);

    expect(screen.getByRole('button', { name: 'Ler', pressed: true })).toBeInTheDocument();
    expect(screen.getAllByText('Ler')).toHaveLength(1);
    expect(screen.getByRole('img', { name: '1 de 2 itens do dia concluídas' })).toBeInTheDocument();
  });
});
