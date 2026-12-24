// @vitest-environment jsdom
/**
 * A página /saude inteira contra a API simulada do modo demonstração (MSW): água, refeição, treino,
 * sono, histórico e plano.
 */
import { healthTodaySchema } from '@ritmo/shared';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import { resetHealth } from '@/mocks/health';
import { HealthPage } from './health-page';

const server = setupServer(...handlers);
// O jsdom não tem rolagem nem medição de tamanho, que as abas usam.
Element.prototype.scrollIntoView = () => {};
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => resetHealth());
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  vi.useRealTimers();
  server.close();
  localStorage.clear();
});

// Relógio fixo ao meio-dia de uma quarta: "hoje" e a semana não mudam no meio de um teste.
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HealthPage />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const section = async (name: string) => within(await screen.findByRole('region', { name }));
const stored = () => api.get('/health/today', { schema: healthTodaySchema });

describe('página Saúde', () => {
  it('soma e tira água', async () => {
    const user = renderPage();
    const water = await section('Água');
    expect(water.getByText('750 ml')).toBeInTheDocument();

    await user.click(water.getByRole('button', { name: 'Garrafa 500 ml' }));
    expect(await water.findByText('1.250 ml')).toBeInTheDocument();

    await user.click(water.getByRole('button', { name: 'Tirar 250 ml' }));
    expect(await water.findByText('1.000 ml')).toBeInTheDocument();
  });

  it('anota uma refeição', async () => {
    const user = renderPage();
    const meals = await section('Refeições');
    await user.click(meals.getByRole('button', { name: 'Anotar almoço' }));

    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));
    expect(dialog.getByRole('alert')).toHaveTextContent('Escreva o que você comeu.');
    await user.type(dialog.getByRole('textbox', { name: 'O que você comeu' }), 'Arroz e feijão');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    expect(await meals.findByText('Arroz e feijão')).toBeInTheDocument();
  });

  it('registra o treino planejado e atualiza a semana', async () => {
    const user = renderPage();
    const workout = await section('Treino de hoje');
    expect(workout.getByText('Treino A')).toBeInTheDocument();
    const before = (await stored()).week.sessions;

    await user.click(workout.getByRole('button', { name: 'Registrar treino' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('textbox', { name: 'Nome (opcional)' })).toHaveValue('Treino A');
    await user.type(dialog.getByRole('spinbutton', { name: 'Duração (minutos)' }), '45');
    await user.type(dialog.getByRole('textbox', { name: 'Distância em km (opcional)' }), '1,5');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    expect(await workout.findByRole('button', { name: 'Editar Treino A' })).toBeInTheDocument();
    const after = await stored();
    expect(after.week.sessions).toBe(before + 1);
    expect(after.workouts[0]).toMatchObject({ durationMinutes: 45, distanceMeters: 1500 });
  });

  it('corrige o sono da noite', async () => {
    const user = renderPage();
    const sleep = await section('Sono desta noite');
    expect(sleep.getByText('7 h 30 min')).toBeInTheDocument();

    await user.click(sleep.getByRole('button', { name: 'Editar sono' }));
    const dialog = within(screen.getByRole('dialog'));
    const wake = dialog.getByLabelText('Acordei às');
    await user.clear(wake);
    await user.type(wake, '07:20');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    expect(await sleep.findByText('8 h')).toBeInTheDocument();
  });

  it('mostra o histórico e permite planejar um dia', async () => {
    const user = renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Histórico' }));
    const days = await section('Dias anotados');
    expect(days.getByText('Ontem')).toBeInTheDocument();
    expect(days.getByText('Sopa de legumes')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Plano' }));
    const plan = await section('Plano da semana');
    await user.click(plan.getByRole('button', { name: 'Planejar sexta' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByRole('textbox', { name: 'Nome do treino' }), 'Treino C');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    expect(await plan.findByText('Treino C')).toBeInTheDocument();
  });
});
