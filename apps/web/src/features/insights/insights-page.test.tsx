// @vitest-environment jsdom
/** A página /insights inteira contra a API simulada (MSW): padrões, amostra, pendências e vazio. */
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { handlers } from '@/mocks/handlers';
import { demoInsights } from '@/mocks/insights';
import { InsightsPage } from './insights-page';

const server = setupServer(...handlers);

beforeAll(() => {
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  server.close();
  localStorage.clear();
});

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <InsightsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('página de Insights', () => {
  it('mostra cada padrão com a frase, o gráfico e de quantos registros saiu', async () => {
    renderPage();
    const card = within(await screen.findByRole('region', { name: 'Dia da semana das conclusões' }));

    expect(card.getByText(/foi terça-feira: 14 de 52/)).toBeInTheDocument();
    expect(card.getByText(/52 tarefas concluídas em 38 dias/)).toBeInTheDocument();
    expect(card.getByRole('list')).toHaveTextContent('Ter14');
    expect(card.getByRole('link')).toHaveAttribute('href', '/tarefas');
    expect(screen.getByText(/não uma causa\.$/, { selector: 'p.max-w-xl' })).toBeInTheDocument();
  });

  it('diz quanto falta registrar', async () => {
    renderPage();
    const pending = within(
      await screen.findByRole('region', { name: 'O que ainda falta registrar' }),
    );

    expect(pending.getByText('4 de 6')).toBeInTheDocument();
    expect(pending.getByRole('progressbar', { name: 'Amostra de Ritmo de estudo' })).toHaveAttribute(
      'aria-valuenow',
      '67',
    );
  });

  it('explica o estado vazio quando nada tem amostra', async () => {
    server.use(
      http.get('/api/v1/insights', () => HttpResponse.json({ ...demoInsights(), patterns: [] })),
    );
    renderPage();

    expect(await screen.findByText('Ainda não há registros suficientes')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'O que ainda falta registrar' })).toBeInTheDocument();
  });

  it('avisa quando a busca falha', async () => {
    server.use(http.get('/api/v1/insights', () => new HttpResponse(null, { status: 500 })));
    renderPage();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
