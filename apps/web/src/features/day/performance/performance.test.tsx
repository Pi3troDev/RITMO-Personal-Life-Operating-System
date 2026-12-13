// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { Performance } from '@ritmo/shared';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { TooltipProvider } from '@/components/ui/tooltip';
import { PerformanceView } from './performance-view';
import { busiestDay, commonMood, comparison, heatLevel } from './summary';
import { WeekPreview } from './week-preview';

const mocks = vi.hoisted(() => ({ usePerformance: vi.fn() }));

vi.mock('../api', () => ({ usePerformance: mocks.usePerformance }));
vi.mock('@/features/auth/api', () => ({ useSession: () => ({ data: { weekStartsOn: 1 } }) }));
vi.mock('@/features/areas/api', () => ({
  useAreaMap: () => new Map([['a1', { id: 'a1', name: 'Trabalho', color: 'trabalho' }]]),
}));

const day = (date: string, tasksDone = 0, mood: Performance['days'][number]['mood'] = null) => ({
  date,
  tasksDone,
  events: 0,
  mood,
});

const week: Performance = {
  from: '2026-12-07',
  to: '2026-12-13',
  days: [
    day('2026-12-07', 1, 'good'),
    day('2026-12-08', 3),
    day('2026-12-09'),
    day('2026-12-10'),
    day('2026-12-11', 0, 'hard'),
    day('2026-12-12'),
    day('2026-12-13'),
  ],
  areas: [
    { areaId: 'a1', tasksDone: 3, minutes: 90 },
    { areaId: null, tasksDone: 1, minutes: 0 },
  ],
  previousTasksDone: 6,
  comparedToDate: true,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 13, 10));
  mocks.usePerformance.mockReturnValue({ data: week, isPending: false, isError: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = (period: 'semana' | 'mes') =>
  render(
    <TooltipProvider>
      <PerformanceView period={period} />
    </TooltipProvider>,
  );

// O jsdom não tem ResizeObserver, que o balão de detalhe usa ao abrir.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

describe('summary', () => {
  it('compares without judging', () => {
    expect(comparison(week, 'semana')).toBe('2 a menos que na semana anterior, até o mesmo dia');
    expect(comparison({ ...week, previousTasksDone: 4, comparedToDate: false }, 'mes')).toBe(
      'O mesmo que no mês anterior',
    );
  });

  it('names the most frequent mood, and none on a tie', () => {
    expect(commonMood(week.days)).toBeNull();
    expect(commonMood([...week.days, day('2026-12-14', 0, 'hard')])).toBe('hard');
    expect(commonMood([day('2026-12-07')])).toBeNull();
  });

  it('finds the busiest day and scales the intensity', () => {
    expect(busiestDay(week.days)?.date).toBe('2026-12-08');
    expect(busiestDay([day('2026-12-07')])).toBeNull();
    expect([0, 1, 5, 10].map((n) => heatLevel(n, 10))).toEqual([0, 1, 2, 4]);
  });
});

describe('PerformanceView', () => {
  it('shows the week: totals, a bar per day, areas and moods', () => {
    show('semana');

    expect(mocks.usePerformance).toHaveBeenLastCalledWith('2026-12-07', '2026-12-13');
    expect(
      screen.getByText('2 a menos que na semana anterior, até o mesmo dia'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Terça-feira, 8 de dezembro: 3 tarefas concluídas' }),
    ).toHaveLength(1);
    expect(screen.getByText('Trabalho')).toBeInTheDocument();
    expect(screen.getByText('Sem área')).toBeInTheDocument();
    // O humor de segunda aparece no gráfico (ponto) e na barra do dia.
    expect(screen.getAllByRole('button', { name: /7 de dezembro.*humor Bom/ })).toHaveLength(2);
  });

  it('shows the detail of the day that was clicked', async () => {
    show('semana');
    expect(screen.getByRole('status')).toHaveTextContent('Clique em um dia');

    await userEvent.click(
      screen.getByRole('button', { name: 'Terça-feira, 8 de dezembro: 3 tarefas concluídas' }),
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Terça-feira, 8 de dezembro: 3 tarefas concluídas',
    );
  });

  it('goes back in time but not into the future', async () => {
    show('semana');
    expect(screen.getByRole('button', { name: 'Próximo período' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Período anterior' }));

    expect(mocks.usePerformance).toHaveBeenLastCalledWith('2026-11-30', '2026-12-06');
    expect(screen.getByRole('button', { name: 'Esta semana' })).toBeInTheDocument();
  });

  it('asks for the calendar month, not for the whole weeks around it', () => {
    show('mes');

    expect(mocks.usePerformance).toHaveBeenLastCalledWith('2026-12-01', '2026-12-31');
    expect(screen.getByRole('heading', { name: 'Dezembro de 2026' })).toBeInTheDocument();
    expect(screen.getByText('mais concluídas', { exact: false })).toBeInTheDocument();
  });

  it('says so when nothing was recorded', () => {
    mocks.usePerformance.mockReturnValue({
      data: { ...week, days: [day('2026-12-07')], areas: [], previousTasksDone: 0 },
      isPending: false,
      isError: false,
    });
    show('semana');

    expect(screen.getByText('Nenhum humor registrado neste período.')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma tarefa concluída neste período.')).toBeInTheDocument();
  });
});

describe('WeekPreview', () => {
  it('summarizes the running week and leads to the week and the month', () => {
    render(
      <MemoryRouter>
        <WeekPreview />
      </MemoryRouter>,
    );

    expect(mocks.usePerformance).toHaveBeenLastCalledWith('2026-12-07', '2026-12-13');
    expect(screen.getByText('4 tarefas concluídas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver semana' })).toHaveAttribute(
      'href',
      '/meu-dia?visao=semana',
    );
    expect(screen.getByRole('link', { name: 'Ver mês' })).toHaveAttribute(
      'href',
      '/meu-dia?visao=mes',
    );
  });
});
