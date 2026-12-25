// @vitest-environment jsdom
/**
 * O sino do topo e a caixinha de avisos contra a API simulada do modo demonstração (MSW): ler, dispensar,
 * desligar um tipo e o texto genérico do aviso do navegador.
 */
import { notificationListSchema } from '@ritmo/shared';
import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/http';
import { handlers } from '@/mocks/handlers';
import { resetNotifications } from '@/mocks/notifications';
import { browserNoticeText } from './browser-notice';
import { NotificationBell } from './notification-bell';

const server = setupServer(...handlers);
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
beforeEach(() => resetNotifications());
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  vi.useRealTimers();
  server.close();
  localStorage.clear();
});

// Os dados de exemplo são montados a partir do dia real; o relógio só fixa a hora, pela manhã,
// para os compromissos do dia ainda não terem passado.
const morning = new Date();
morning.setHours(8, 0, 0, 0);
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(morning);

const fetchList = () => api.get('/notifications', { schema: notificationListSchema });

async function openBox() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: /^Notificações/ }));
  return user;
}

describe('caixinha de notificações', () => {
  it('marca um aviso como lido, dispensa outro e atualiza o contador', async () => {
    const user = await openBox();
    const { items, unread } = await fetchList();
    // Títulos sem repetição (a mesma aula pode aparecer hoje e amanhã).
    const [first, second] = items.filter((a) => items.filter((b) => b.title === a.title).length === 1);
    expect(await screen.findByRole('button', { name: `Notificações: ${unread} não lidas`, hidden: true })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: `Marcar como lido: ${first!.title}` }));
    await user.click(await screen.findByRole('button', { name: `Dispensar: ${second!.title}` }));

    expect(
      await screen.findByRole('button', { name: `Notificações: ${unread - 2} não lidas`, hidden: true }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `Dispensar: ${second!.title}` })).not.toBeInTheDocument();
  });

  it('marca tudo como lido e zera o contador', async () => {
    const user = await openBox();

    await user.click(await screen.findByRole('button', { name: 'Marcar tudo como lido' }));

    expect(await screen.findByRole('button', { name: 'Notificações', hidden: true })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Marcar tudo como lido' })).not.toBeInTheDocument(),
    );
  });

  it('deixa de mostrar o tipo que a pessoa desliga', async () => {
    const user = await openBox();
    // Sempre há tarefa que vence hoje nos dados de exemplo; hábitos dependem do dia da semana.
    const task = (await fetchList()).items.find((item) => item.type === 'task')!;
    expect(await screen.findByRole('button', { name: `Dispensar: ${task.title}` })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Preferências de notificações' }));
    const toggle = await screen.findByRole('switch', { name: /^Tarefas/ });
    await user.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    await user.click(screen.getByRole('button', { name: 'Voltar aos avisos' }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: `Dispensar: ${task.title}` })).not.toBeInTheDocument(),
    );
  });

  it('o aviso do navegador só diz a quantidade', () => {
    expect(browserNoticeText(1)).toBe('Você tem 1 aviso novo.');
    expect(browserNoticeText(3)).toBe('Você tem 3 avisos novos.');
  });
});
