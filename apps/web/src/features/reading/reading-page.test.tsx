// @vitest-environment jsdom
/**
 * A página /leitura inteira contra a API simulada do modo demonstração (MSW): avançar a leitura,
 * adicionar um livro, terminar e guardar uma citação.
 */
import { bookQuoteSchema } from '@ritmo/shared';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { api } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import { resetReading } from '@/mocks/reading';
import { ReadingPage } from './reading-page';

const server = setupServer(...handlers);
// O jsdom não tem rolagem nem medição de tamanho, que as abas dos detalhes usam.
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
beforeEach(() => resetReading());
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  vi.useRealTimers();
  server.close();
  localStorage.clear();
});

// Relógio fixo ao meio-dia: "hoje" não muda no meio de um teste.
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ReadingPage />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const readingNow = async () =>
  within(await screen.findByRole('region', { name: 'Lendo agora' }));

describe('página de Leitura', () => {
  it('avança a página e conta o que foi lido hoje', async () => {
    const user = renderPage();
    const section = await readingNow();

    const field = section.getByRole('spinbutton', { name: 'Página atual de Arquitetura Limpa' });
    await user.clear(field);
    await user.type(field, '180');
    await user.click(within(field.closest('form')!).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('listitem', { name: /32 páginas/ })).toBeInTheDocument();
    expect(await section.findByText('180')).toBeInTheDocument();
  });

  it('adiciona um livro com o total de páginas e a página atual', async () => {
    const user = renderPage();
    await readingNow();

    await user.click(screen.getByRole('button', { name: 'Adicionar livro' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Colocar na estante' }));
    expect(dialog.getByRole('alert')).toHaveTextContent('Informe o nome do livro.');

    await user.type(dialog.getByLabelText('Nome do livro'), 'Código Limpo');
    await user.type(dialog.getByLabelText('Total de páginas'), '425');
    await user.type(dialog.getByLabelText('Em que página você está? (opcional)'), '85');
    await user.click(dialog.getByRole('button', { name: 'Colocar na estante' }));

    const section = await readingNow();
    expect(await section.findByRole('button', { name: 'Abrir Código Limpo' })).toBeInTheDocument();
    expect(section.getByRole('progressbar', { name: 'Progresso de Código Limpo' })).toHaveAttribute(
      'aria-valuenow',
      '20',
    );
  });

  it('comemora ao chegar na última página', async () => {
    const user = renderPage();
    const section = await readingNow();

    const field = section.getByRole('spinbutton', { name: 'Página atual de Entendendo Algoritmos' });
    await user.clear(field);
    await user.type(field, '264');
    await user.click(within(field.closest('form')!).getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('dialog', { name: 'Livro terminado!' })).toBeInTheDocument();
  });

  it('filtra a estante e guarda uma citação nos detalhes do livro', async () => {
    const user = renderPage();
    const shelf = within(await screen.findByRole('region', { name: 'Sua estante' }));

    await user.click(shelf.getByRole('button', { name: /Quero ler/ }));
    expect(shelf.queryByRole('button', { name: 'Abrir Arquitetura Limpa' })).not.toBeInTheDocument();
    await user.click(shelf.getByRole('button', { name: 'Abrir Refatoração' }));

    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByRole('textbox', { name: 'Citação' }), 'Pequenos passos.');
    await user.click(dialog.getByRole('button', { name: 'Guardar' }));
    expect(await dialog.findByText('Pequenos passos.')).toBeInTheDocument();

    await expect(
      api.get('/books/book-4/quotes', { schema: z.array(bookQuoteSchema) }),
    ).resolves.toHaveLength(1);
  });
});
