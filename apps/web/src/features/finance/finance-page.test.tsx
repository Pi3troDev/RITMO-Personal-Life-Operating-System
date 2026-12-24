// @vitest-environment jsdom
/**
 * A página /financas contra a API simulada do modo demonstração (MSW): saldos, lançar, editar e
 * excluir, contas fixas, investimentos e metas.
 */
import { accountSchema, financeOverviewSchema, transactionSchema } from '@ritmo/shared';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { formatCurrency } from '@/lib/format';
import { api } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import { FinancePage } from './finance-page';

const server = setupServer(...handlers);
// O jsdom não tem rolagem nem medição de tamanho, que as abas, as listas e o gráfico usam.
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture = () => false;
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
      <FinancePage />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const overview = () =>
  api.get('/finance/overview', { query: { month: '2026-12' }, schema: financeOverviewSchema });
const transactions = () =>
  api.get('/finance/transactions', {
    query: { month: '2026-12' },
    schema: z.array(transactionSchema),
  });

/** O texto da tela usa espaço rígido entre "R$" e o número. */
const money = (cents: number) => formatCurrency(cents).replace(/\s/g, ' ');

const dialog = () => within(screen.getByRole('dialog'));

describe('página de Finanças', () => {
  it('mostra o saldo total com o investimento pelo valor atual', async () => {
    renderPage();
    const balances = await screen.findByRole('region', { name: 'Saldos de hoje' });
    const data = await overview();

    expect(balances).toHaveTextContent(money(data.totalCents));
    expect(data.investedCents).toBe(103_450);
    expect(data.totalCents).toBe(data.availableCents + data.reservedCents + data.investedCents);
  });

  it('lança, edita e exclui uma saída digitada em reais', async () => {
    const user = renderPage();
    await screen.findByRole('region', { name: 'Saldos de hoje' });
    const before = (await overview()).expenseCents;

    await user.click(screen.getByRole('button', { name: 'Novo lançamento' }));
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));
    expect(dialog().getByRole('alert')).toHaveTextContent('Informe um valor válido');
    await user.type(dialog().getByLabelText('Descrição'), 'Livro');
    await user.type(dialog().getByLabelText('Valor (R$)'), '1.234,29');
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await overview()).expenseCents).toBe(before + 123_429);

    await user.click(screen.getByRole('tab', { name: 'Lançamentos' }));
    await user.click(await screen.findByRole('button', { name: 'Editar Livro' }));
    const amount = dialog().getByLabelText('Valor (R$)');
    expect(amount).toHaveValue('1234,29');
    await user.clear(amount);
    await user.type(amount, '0,10');
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await overview()).expenseCents).toBe(before + 10);

    await user.click(screen.getByRole('button', { name: 'Editar Livro' }));
    await user.click(dialog().getByRole('button', { name: 'Excluir' }));
    await user.click(dialog().getByRole('button', { name: 'Confirmar exclusão' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Editar Livro' })).not.toBeInTheDocument(),
    );
  });

  it('lança uma conta fixa uma vez e planeja uma categoria', async () => {
    const user = renderPage();
    await screen.findByRole('region', { name: 'Saldos de hoje' });
    await user.click(screen.getByRole('tab', { name: 'Planejamento' }));

    await user.click(await screen.findByRole('button', { name: 'Lançar Internet' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Lançar Internet' })).not.toBeInTheDocument(),
    );
    expect((await transactions()).filter((t) => t.description === 'Internet')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Editar planejamento de Lazer' }));
    const limit = dialog().getByLabelText('Planejado (R$)');
    await user.clear(limit);
    await user.type(limit, '999,99');
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await overview()).budgets.find((b) => b.categoryId === 'cat-leisure')?.limitCents).toBe(
      99_999,
    );
  });

  it('atualiza o valor de um investimento e cria uma meta', async () => {
    const user = renderPage();
    await screen.findByRole('region', { name: 'Saldos de hoje' });

    await user.click(screen.getByRole('tab', { name: 'Investimentos' }));
    const item = within(await screen.findByRole('listitem', { name: 'Tesouro Selic' }));
    await user.click(item.getByRole('button', { name: 'Atualizar valor' }));
    const value = dialog().getByLabelText('Valor atual (R$)');
    await user.clear(value);
    await user.type(value, '2.000,00');
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const accounts = await api.get('/finance/accounts', { schema: z.array(accountSchema) });
    expect(accounts.find((a) => a.id === 'acc-invest')?.currentValueCents).toBe(200_000);

    await user.click(screen.getByRole('tab', { name: 'Metas' }));
    await user.click(await screen.findByRole('button', { name: 'Nova meta' }));
    await user.type(dialog().getByLabelText('Nome'), 'Computador');
    await user.type(dialog().getByLabelText('Quanto guardar (R$)'), '4.000');
    await user.type(dialog().getByLabelText('Já guardado (R$)'), '1.000');
    await user.click(dialog().getByRole('button', { name: 'Salvar' }));

    const goal = await screen.findByRole('listitem', { name: 'Computador' });
    expect(within(goal).getByText('25%')).toBeInTheDocument();
  });
});
