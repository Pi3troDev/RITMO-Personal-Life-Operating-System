// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { Habit, HabitCheckin } from '@ritmo/shared';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { byMonth, byWeekday, dailyTotals, rateOf, strongestDay } from './charts/insights-data';
import { HabitsPage } from './habits-page';
import { dayRate, indexCheckins } from './summary';

const mocks = vi.hoisted(() => ({
  habits: [] as unknown[],
  checkins: [] as unknown[],
  mark: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('./api', () => ({
  useHabits: () => ({ data: mocks.habits, isPending: false, isError: false }),
  useHabitCheckins: (from: string, to: string) => ({
    data: (mocks.checkins as HabitCheckin[]).filter((c) => c.date >= from && c.date <= to),
    isError: false,
  }),
  useSetCheckin: () => ({ mutate: mocks.mark }),
  useSaveHabit: () => ({ mutate: mocks.save, isPending: false }),
  useDeleteHabit: () => ({ mutate: mocks.remove }),
}));
vi.mock('@/features/areas/api', () => ({ useAreas: () => ({ data: [] }) }));

beforeEach(() => {
  // Domingo, 13/12/2026, meio-dia.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 13, 12));
  // O Chrome devolve uma Promise aqui; o jsdom nem tem o método.
  Element.prototype.scrollIntoView = vi.fn(() => Promise.resolve()) as never;
  // As dicas dos gráficos medem o próprio tamanho, e o jsdom não tem isso.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  mocks.habits = [];
  mocks.checkins = [];
});

function habit(name: string, extra: Partial<Habit> = {}): Habit {
  return {
    id: name,
    name,
    icon: 'book',
    color: 'amber',
    areaId: null,
    goalId: null,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    suggestedTime: null,
    targetType: 'check',
    targetValue: null,
    targetUnit: null,
    notes: null,
    status: 'active',
    createdAt: '2026-12-01T12:00:00Z',
    schedule: [{ from: '2026-12-01', weekdays: extra.weekdays ?? [0, 1, 2, 3, 4, 5, 6] }],
    stats: { currentStreak: 0, bestStreak: 0, rate30d: 0 },
    ...extra,
  };
}

const water = habit('Água', { targetType: 'quantity', targetValue: 8, targetUnit: 'copos' });

function open() {
  render(
    <TooltipProvider>
      <MemoryRouter>
        <HabitsPage />
      </MemoryRouter>
    </TooltipProvider>,
  );
  return userEvent.setup();
}

const lastMark = () => mocks.mark.mock.lastCall?.[0];

describe('HabitsPage', () => {
  it('oferece começos prontos quando não há hábitos', async () => {
    const user = open();

    await user.click(screen.getByRole('button', { name: /Beber água/ }));

    expect(mocks.save.mock.lastCall?.[0].input).toMatchObject({ name: 'Beber água', targetValue: 8 });
  });

  it('abre os modelos de novo, sem repetir o que já existe, e volta pela seta', async () => {
    mocks.habits = [habit('Ler')];
    const user = open();

    await user.click(screen.getByRole('button', { name: 'Novo hábito' }));
    expect(screen.getByRole('button', { name: /Ler.*Já adicionado/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Academia/ }));
    expect(mocks.save.mock.lastCall?.[0].input).toMatchObject({ name: 'Academia' });
    // Continua nos modelos para dar para escolher outro.
    expect(screen.getByRole('heading', { name: 'Sugestões' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('marca o hábito de hoje com um toque e desmarca com outro', async () => {
    mocks.habits = [habit('Ler', { stats: { currentStreak: 7, bestStreak: 7, rate30d: 1 } })];
    let user = open();
    expect(screen.getByText('7 dias seguidos')).toBeInTheDocument();
    expect(screen.getByText('Falta 1 para hoje.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Marcar Ler como feito' }));
    expect(lastMark()).toMatchObject({ date: '2026-12-13', status: 'done' });

    cleanup();
    mocks.checkins = [{ habitId: 'Ler', date: '2026-12-13', status: 'done', value: null }];
    user = open();
    expect(screen.getByText('Os de hoje estão todos registrados.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Desmarcar Ler' }));
    expect(lastMark()).toMatchObject({ status: null });
  });

  it('mostra todos os hábitos, também os que não são de hoje', () => {
    mocks.habits = [habit('Ler'), habit('Inglês', { weekdays: [1, 2, 3, 4, 5] })];
    open();

    // Hoje é domingo.
    const others = within(screen.getByRole('region', { name: 'Em outros dias' }));
    expect(others.getByRole('button', { name: 'Abrir Inglês' })).toHaveTextContent('Volta amanhã');
    expect(others.queryByRole('button', { name: 'Abrir Ler' })).not.toBeInTheDocument();
  });

  it('abre a página de um hábito e volta para todos', async () => {
    mocks.habits = [habit('Ler', { stats: { currentStreak: 2, bestStreak: 9, rate30d: 0.5 } }), habit('Correr')];
    const user = open();

    await user.click(screen.getByRole('button', { name: 'Ver detalhes de Ler' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Ler' })).toBeInTheDocument();
    expect(screen.getByText('9 dias')).toBeInTheDocument();
    expect(screen.queryByText('Correr')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ler, 9 de dezembro: sem registro' }));
    expect(lastMark()).toMatchObject({ date: '2026-12-09', status: 'done' });

    await user.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByRole('button', { name: 'Abrir Correr' })).toBeInTheDocument();
  });

  it('soma e subtrai a quantidade', async () => {
    mocks.habits = [water];
    mocks.checkins = [{ habitId: 'Água', date: '2026-12-13', status: 'partial', value: 1 }];
    const user = open();
    expect(screen.getByText('1 de 8 copos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aumentar Água' }));
    expect(lastMark()).toMatchObject({ status: 'done', value: 2 });
    await user.click(screen.getByRole('button', { name: 'Diminuir Água' }));
    expect(lastMark()).toMatchObject({ status: null });
  });

  it('corrige o passado na tabela, como feito ou folga, e não deixa marcar o futuro', async () => {
    mocks.habits = [habit('Ler')];
    const user = open();
    const table = within(screen.getByRole('table'));

    await user.click(table.getByRole('button', { name: 'Ler, 10 de dezembro: sem registro' }));
    expect(lastMark()).toMatchObject({ date: '2026-12-10', status: 'done' });

    await user.click(screen.getByRole('radio', { name: 'Folga' }));
    await user.click(table.getByRole('button', { name: 'Ler, 11 de dezembro: sem registro' }));
    expect(lastMark()).toMatchObject({ date: '2026-12-11', status: 'skipped' });

    expect(table.getByRole('button', { name: 'Ler, 14 de dezembro: sem registro' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });

  it('pede quanto por dia antes de criar um hábito de quantidade', async () => {
    mocks.habits = [habit('Ler')];
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Novo hábito' }));
    await user.click(screen.getByRole('button', { name: 'Criar do zero' }));
    await user.type(screen.getByLabelText('Nome'), 'Alongar');
    await user.click(screen.getByRole('button', { name: 'Quantidade' }));

    await user.click(screen.getByRole('button', { name: 'Criar hábito' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe quanto por dia.');

    await user.type(screen.getByLabelText('Quanto por dia'), '3');
    await user.click(screen.getByRole('button', { name: 'Criar hábito' }));
    expect(mocks.save.mock.lastCall?.[0].input).toMatchObject({ name: 'Alongar', targetValue: 3 });
  });

  it('volta do hábito para a tela pela seta, sem salvar', async () => {
    mocks.habits = [habit('Ler')];
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Abrir Ler' }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Voltar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('só exclui depois de um segundo toque', async () => {
    mocks.habits = [habit('Ler')];
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Abrir Ler' }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Excluir com todos os registros' }));
    expect(mocks.remove.mock.lastCall?.[0]).toBe('Ler');
  });
});

describe('Evolução', () => {
  const done = (id: string, date: string): HabitCheckin => ({ habitId: id, date, status: 'done', value: null });

  it('troca para os gráficos, mostra um anel por hábito e abre o hábito por ele', async () => {
    mocks.habits = [habit('Ler', { stats: { currentStreak: 0, bestStreak: 4, rate30d: 0.5 } })];
    mocks.checkins = [done('Ler', '2026-12-10'), done('Ler', '2026-12-11')];
    const user = open();

    await user.click(screen.getByRole('link', { name: /Evolução/ }));

    expect(screen.getByRole('img', { name: 'Ler: 50% nos últimos 30 dias' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('2 dias com algo feito nos últimos 12 meses.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Abrir Ler' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Ler' })).toBeInTheDocument();
  });

  it('anda pelo mapa do ano com as setas', async () => {
    mocks.habits = [habit('Ler')];
    mocks.checkins = [done('Ler', '2026-12-12')];
    const user = open();
    await user.click(screen.getByRole('link', { name: /Evolução/ }));

    const today = screen.getByRole('button', { name: '13 de dezembro de 2026: nada registrado' });
    today.focus();
    await user.keyboard('{ArrowUp}');

    expect(screen.getByRole('button', { name: '12 de dezembro de 2026: 1 de 1 feitos' })).toHaveFocus();
  });
});

describe('cálculo dos gráficos', () => {
  const done = (date: string, status: HabitCheckin['status'] = 'done'): HabitCheckin => ({
    habitId: 'Ler',
    date,
    status,
    value: null,
  });
  const totalsOf = (h: Habit, checkins: HabitCheckin[]) =>
    new Map(dailyTotals([h], checkins, '2026-12-13').map((t) => [t.date, t]));

  it('não cobra folga, o dia de hoje em aberto nem o que veio antes do hábito', () => {
    const totals = totalsOf(habit('Ler'), [done('2026-12-10'), done('2026-12-11', 'skipped')]);

    expect(totals.get('2026-12-10')).toMatchObject({ expected: 1, done: 1 });
    expect(totals.get('2026-12-11')?.expected).toBe(0);
    expect(totals.get('2026-12-12')).toMatchObject({ expected: 1, done: 0 });
    expect(totals.get('2026-12-13')?.expected).toBe(0);
    expect(totals.get('2026-11-30')?.expected).toBe(0);
  });

  it('usa os dias que valiam em cada época', () => {
    const paused = habit('Ler', {
      status: 'paused',
      schedule: [
        { from: '2026-12-01', weekdays: [0, 1, 2, 3, 4, 5, 6] },
        { from: '2026-12-08', weekdays: [] },
      ],
    });
    const totals = totalsOf(paused, []);

    expect(totals.get('2026-12-07')?.expected).toBe(1);
    expect(totals.get('2026-12-09')?.expected).toBe(0);
  });

  it('um dia registrado antes da criação puxa o começo para trás', () => {
    expect(totalsOf(habit('Ler'), [done('2026-11-29')]).get('2026-11-30')?.expected).toBe(1);
  });

  it('agrupa por mês e aponta o dia da semana mais forte', () => {
    const totals = dailyTotals(
      [habit('Ler')],
      [done('2026-12-01'), done('2026-12-08'), done('2026-12-02')],
      '2026-12-13',
    );

    expect(byMonth(totals)).toHaveLength(12);
    expect(rateOf(byMonth(totals).at(-1)!)).toBe(3 / 12);
    expect(strongestDay(byWeekday(totals, '2026-12-01'))?.day).toBe(2);
  });
});

describe('dayRate', () => {
  it('ignora folga e não cobra antes de o hábito existir', () => {
    const habits = [habit('A'), habit('B'), habit('C')];
    const marks = indexCheckins([
      { habitId: 'A', date: '2026-12-10', status: 'done', value: null },
      { habitId: 'B', date: '2026-12-10', status: 'skipped', value: null },
    ]);

    expect(dayRate(habits, marks, '2026-12-10')).toBe(0.5);
    expect(dayRate(habits, marks, '2026-11-10')).toBeNull();
  });
});
