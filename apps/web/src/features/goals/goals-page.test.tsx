// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { Goal } from '@ritmo/shared';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoalsPage } from './goals-page';
import { deadlineText, metricText, nextStep } from './summary';

const mocks = vi.hoisted(() => ({
  goals: [] as unknown[],
  save: vi.fn(),
  toggle: vi.fn(),
  addStep: vi.fn(),
  advance: vi.fn(),
  createTask: vi.fn(),
}));

const idle = (mutate = vi.fn()) => ({ mutate, isPending: false });

vi.mock('./api', () => ({
  useGoals: () => ({ data: mocks.goals, isPending: false, isError: false }),
  useSaveGoal: () => idle(mocks.save),
  useDeleteGoal: () => idle(),
  useAdvanceGoal: () => idle(mocks.advance),
  useAddMilestone: () => idle(mocks.addStep),
  useToggleMilestone: () => idle(mocks.toggle),
  useDeleteMilestone: () => idle(),
}));
vi.mock('@/features/habits/api', () => ({
  useHabits: () => ({ data: [] }),
  useHabitCheckins: () => ({ data: [] }),
  useSetCheckin: () => idle(),
}));
vi.mock('@/features/tasks/api', () => ({
  useTasks: () => ({ data: [] }),
  useCreateTask: () => idle(mocks.createTask),
  useUpdateTask: () => idle(),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 13, 12));
  // O Chrome devolve uma Promise aqui; o jsdom nem tem o método.
  Element.prototype.scrollIntoView = vi.fn(() => Promise.resolve()) as never;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  mocks.goals = [];
});

function goal(name: string, extra: Partial<Goal> = {}): Goal {
  return {
    id: name,
    name,
    description: null,
    category: 'personal',
    color: 'sky',
    icon: 'plane',
    areaId: null,
    status: 'active',
    startDate: '2026-12-01',
    targetDate: null,
    progressMode: 'milestones',
    progress: 0,
    metric: null,
    linkedAccountId: null,
    milestones: [],
    habitIds: [],
    openTaskCount: 0,
    doneTaskCount: 0,
    lastActivityAt: null,
    history: [],
    createdAt: '2026-12-01T12:00:00Z',
    ...extra,
  };
}

const step = (id: string, done: boolean) => ({
  id,
  title: id,
  done,
  dueDate: null,
  completedAt: null,
  position: 0,
});

function renderPage() {
  render(
    <MemoryRouter>
      <GoalsPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe('GoalsPage', () => {
  it('oferece sugestões que só preenchem o formulário', async () => {
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: /Reserva de emergência/ }));
    const form = screen.getByRole('dialog');
    expect(within(form).getByLabelText('Nome')).toHaveValue('Reserva de emergência');
    expect(within(form).getByLabelText('Quanto quer guardar')).toHaveValue('5000,00');
    expect(mocks.save).not.toHaveBeenCalled();

    await user.click(within(form).getByRole('button', { name: 'Criar objetivo' }));
    expect(mocks.save.mock.calls[0]?.[0].input).toMatchObject({
      progressMode: 'metric',
      metric: { kind: 'money', target: 500_000 },
    });
  });

  it('pede a quantidade antes de criar um objetivo por número', async () => {
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Novo objetivo' }));
    await user.type(screen.getByLabelText('Nome'), 'Correr');
    await user.click(screen.getByRole('button', { name: /Por quantidade/ }));
    await user.click(screen.getByRole('button', { name: 'Criar objetivo' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Informe a quantidade');
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('marca o próximo passo direto do cartão', async () => {
    mocks.goals = [
      goal('Viagem', { milestones: [step('Passaporte', true), step('Passagem', false)] }),
    ];
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Concluir o marco Passagem' }));

    expect(mocks.toggle.mock.calls[0]?.[0]).toMatchObject({ milestoneId: 'Passagem', done: true });
  });

  it('abre o objetivo e volta para a lista', async () => {
    mocks.goals = [goal('Viagem', { description: 'Ver o mundo' })];
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Abrir Viagem' }));
    expect(screen.getByText('“Ver o mundo”')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Novo marco'), 'Visto{enter}');
    expect(mocks.addStep.mock.calls[0]?.[0]).toEqual({ goalId: 'Viagem', title: 'Visto' });
    await user.type(screen.getByLabelText('Nova tarefa deste objetivo'), 'Tirar foto{enter}');
    expect(mocks.createTask.mock.calls[0]?.[0]).toEqual({ title: 'Tirar foto', goalId: 'Viagem' });

    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('button', { name: 'Abrir Viagem' })).toBeInTheDocument();
  });

  it('atualiza o valor guardado em centavos', async () => {
    const metric = { kind: 'money' as const, current: 0, target: 100_000, unit: '' };
    mocks.goals = [goal('Reserva', { progressMode: 'metric', metric })];
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Abrir Reserva' }));
    await user.type(screen.getByLabelText('Valor guardado até agora'), '250,50{enter}');

    expect(mocks.advance.mock.calls[0]?.[0]).toEqual({ id: 'Reserva', value: 25_050 });
  });

  it('deixa marcar como conquistado só quando chega a 100%', async () => {
    mocks.goals = [goal('Feito', { progress: 100 }), goal('Meio', { progress: 50 })];
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Abrir Meio' }));
    expect(
      screen.queryByRole('button', { name: /Marcar como conquistado/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    await user.click(screen.getByRole('button', { name: 'Abrir Feito' }));
    await user.click(screen.getByRole('button', { name: /Marcar como conquistado/ }));

    expect(mocks.save.mock.calls[0]?.[0].input.status).toBe('completed');
  });
});

describe('resumo do objetivo', () => {
  it('escreve o prazo, o número e o próximo passo', () => {
    expect(deadlineText(goal('a'))).toBeNull();
    expect(deadlineText(goal('a', { targetDate: '2026-12-13' }))).toBe('O prazo é hoje');
    expect(deadlineText(goal('a', { targetDate: '2026-12-14' }))).toBe('Falta 1 dia');
    expect(deadlineText(goal('a', { targetDate: '2026-12-23' }))).toBe('Faltam 10 dias');
    expect(deadlineText(goal('a', { targetDate: '2026-12-12' }))).toBe('O prazo foi ontem');
    expect(deadlineText(goal('a', { targetDate: '2026-12-03' }))).toBe('O prazo foi há 10 dias');
    expect(
      metricText(goal('a', { metric: { kind: 'count', current: 4, target: 12, unit: 'livros' } })),
    ).toBe('4 de 12 livros');
    expect(nextStep(goal('a', { milestones: [step('x', true), step('y', false)] }))?.title).toBe(
      'y',
    );
  });
});
