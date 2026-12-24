// @vitest-environment jsdom
/**
 * A página /espiritualidade contra a API simulada do modo demonstração (MSW): marcar capítulos,
 * responder um pedido com testemunho, registrar um jejum e salvar o devocional.
 */
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { handlers } from '@/mocks/handlers';
import { resetSpiritual } from '@/mocks/spiritual';
import { SpiritualPage } from './spiritual-page';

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
beforeEach(() => resetSpiritual());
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
      <SpiritualPage />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('página de Espiritualidade', () => {
  it('marca um capítulo e atualiza o total, com o texto só num link externo', async () => {
    const user = renderPage();
    const total = await screen.findByRole('region', { name: 'Total lido' });
    expect(total).toHaveTextContent('33 de 1189');

    await user.click(screen.getByRole('button', { name: 'Gênesis: 0 de 50 capítulos lidos' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Capítulo 1' }));

    expect(await dialog.findByText(/1 de 50 capítulos lidos/)).toBeInTheDocument();
    const link = dialog.getByRole('link', { name: /Ler Gênesis 2/ });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
    await user.click(dialog.getByRole('button', { name: 'Fechar' }));
    expect(total).toHaveTextContent('34 de 1189');
  });

  it('marca um pedido como respondido, com testemunho', async () => {
    const user = renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Oração' }));

    await user.click(
      await screen.findByRole('button', { name: /Editar o pedido Sabedoria/ }),
    );
    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByLabelText('Situação'), 'answered');
    await user.type(dialog.getByLabelText('Testemunho (opcional)'), 'Veio a clareza.');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await user.click(await screen.findByRole('button', { name: /Respondidos 2/ }));
    expect(screen.getByText('Veio a clareza.')).toBeInTheDocument();
  });

  it('registra um jejum, mostra o tempo e encerra', async () => {
    const user = renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Jejum' }));

    await user.click(await screen.findByRole('button', { name: 'Registrar jejum' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('Tipo'), 'Parcial');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    const ongoing = await screen.findByRole('region', { name: 'Jejum em andamento' });
    expect(ongoing).toHaveTextContent('0 min');
    await user.click(within(ongoing).getByRole('button', { name: 'Encerrar agora' }));
    expect(await screen.findByText('Parcial')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Jejum em andamento' })).not.toBeInTheDocument();
  });

  it('salva o devocional do dia e recusa um vazio', async () => {
    const user = renderPage();
    await user.click(await screen.findByRole('tab', { name: 'Palavra' }));

    await user.click(await screen.findByRole('button', { name: 'Salvar devocional' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva ao menos um dos campos.');

    await user.type(screen.getByLabelText('Passagem'), 'Romanos 8');
    await user.click(screen.getByRole('button', { name: 'Salvar devocional' }));
    const history = await screen.findByRole('list', { name: 'Devocionais anteriores' });
    expect(await within(history).findByText('Romanos 8')).toBeInTheDocument();
  });
});
