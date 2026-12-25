// @vitest-environment jsdom
/**
 * A página /revisoes inteira contra a API simulada do modo demonstração (MSW): números, navegação,
 * reflexão, conclusão e histórico.
 */
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { handlers } from '@/mocks/handlers';
import { resetReviews } from '@/mocks/reviews';
import { ReviewsPage } from './reviews-page';

const server = setupServer(...handlers);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => resetReviews());
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  vi.useRealTimers();
  server.close();
  localStorage.clear();
});

// Relógio fixo ao meio-dia de uma quarta: a semana vai de 14 a 20 de dezembro.
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0));

function renderPage(url = '/revisoes') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={client}>
        <ReviewsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const region = async (name: string) => within(await screen.findByRole('region', { name }));

describe('página de Revisões', () => {
  it('mostra os números da semana comparados com a anterior', async () => {
    renderPage();

    expect(await screen.findByText('14 a 20 de dezembro de 2026')).toBeInTheDocument();
    const study = await region('Estudos');
    expect(study.getByText('1h 45min')).toBeInTheDocument();
    expect(screen.getByText(/até o mesmo dia/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeDisabled();
  });

  it('não mostra módulo nenhum em um período sem registro', async () => {
    renderPage('/revisoes?data=2024-03-13');

    expect(await screen.findByText(/Nada registrado neste período/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Finanças' })).not.toBeInTheDocument();
  });

  it('guarda o rascunho não salvo ao trocar de semana', async () => {
    const user = renderPage();
    await user.type(await screen.findByLabelText('O que foi bem?'), 'Rascunho');

    await user.click(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(await screen.findByText('7 a 13 de dezembro de 2026')).toBeInTheDocument();
    expect(screen.getByLabelText('O que foi bem?')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Próxima semana' }));

    expect(await screen.findByDisplayValue('Rascunho')).toBeInTheDocument();
  });

  it('conclui a revisão, leva o foco para a semana seguinte e guarda no histórico', async () => {
    const user = renderPage('/revisoes?data=2026-12-09');
    await user.type(await screen.findByLabelText('Foco do próximo período'), 'Dormir cedo');
    await user.click(screen.getByRole('button', { name: 'Concluir revisão' }));

    expect(await screen.findByText(/Concluída em/)).toBeInTheDocument();
    const history = await region('Histórico');
    expect(await history.findByRole('button', { name: /Concluída · Dormir cedo/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Próxima semana' }));
    const focus = await region('Foco que você definiu antes');
    expect(focus.getByText('Dormir cedo')).toBeInTheDocument();
  });

  it('apaga a revisão depois de confirmar', async () => {
    const user = renderPage();
    await user.type(await screen.findByLabelText('O que melhorar?'), 'Pausas');
    await user.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar revisão' }));
    await user.click(screen.getByRole('button', { name: 'Apagar de vez' }));

    const history = await region('Histórico');
    expect(await history.findByText('As revisões que você salvar aparecem aqui.')).toBeInTheDocument();
    expect(screen.getByLabelText('O que melhorar?')).toHaveValue('');
  });
});
