// @vitest-environment jsdom
/**
 * A lista e o editor contra os quadros simulados do modo demonstração. O jsdom não desenha, então
 * o React Flow recebe medidas de mentira.
 */
import '@testing-library/jest-dom/vitest';
import { devBoardSchema, devBoardSummarySchema, type DevBoard } from '@ritmo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { z } from 'zod';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { api } from '@/lib/http';
import { boardHandlers, resetBoards } from '@/mocks/boards';
import { BoardsView } from './boards-view';

const server = setupServer(...boardHandlers);
const WAIT = { timeout: 8000 };

beforeAll(async () => {
  globalThis.ResizeObserver = class {
    constructor(private readonly callback: ResizeObserverCallback) {}
    observe(target: Element) {
      this.callback([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  };
  globalThis.DOMMatrixReadOnly = class {
    m22 = 1;
  } as unknown as typeof DOMMatrixReadOnly;
  Object.defineProperties(HTMLElement.prototype, {
    offsetWidth: { get: () => 800, configurable: true },
    offsetHeight: { get: () => 600, configurable: true },
  });
  (SVGElement.prototype as unknown as { getBBox: () => object }).getBBox = () => ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  localStorage.setItem('ritmo:demo-session', '1');
  server.listen({ onUnhandledFrame: 'error' });
  // O pedaço do editor é carregado antes, para o primeiro teste não esperar a transformação.
  await import('./editor/board-editor');
}, 60_000);
afterEach(() => {
  cleanup();
  resetBoards();
});
afterAll(() => {
  server.close();
  localStorage.clear();
});

function renderView(path = '/dev?aba=quadros') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <BoardsView />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const list = () => api.get('/dev/boards', { schema: z.array(devBoardSummarySchema) });
const read = (id: string) => api.get(`/dev/boards/${id}`, { schema: devBoardSchema });
const demo = () => read('board-demo');

async function openDemo() {
  const user = renderView('/dev?aba=quadros&quadro=board-demo');
  const toolbar = await screen.findByRole('toolbar', { name: 'Elementos' }, WAIT);
  const editor = toolbar.closest<HTMLElement>('[role="dialog"]')!;
  return { user, editor: within(editor) };
}

const saved = async (check: (board: DevBoard) => void) =>
  waitFor(async () => check(await demo()), WAIT);

describe('lista de quadros', { timeout: 30_000 }, () => {
  it('cria a partir de um modelo e já abre o editor', async () => {
    const user = renderView();
    await user.click(await screen.findByRole('button', { name: 'Novo quadro' }));
    await user.click(screen.getByRole('radio', { name: /Fluxo de login/ }));
    await user.click(screen.getByRole('button', { name: 'Criar quadro' }));

    expect(await screen.findByRole('textbox', { name: 'Nome do quadro' }, WAIT)).toHaveValue(
      'Fluxo de login',
    );
    expect(await screen.findByText('Dados corretos?')).toBeInTheDocument();
    expect(await list()).toHaveLength(2);
  });

  it('renomeia e só apaga depois de confirmar', async () => {
    const user = renderView();
    await user.click(await screen.findByRole('button', { name: 'Renomear Arquitetura com fila' }));
    const field = screen.getByRole('textbox', { name: 'Nome' });
    await user.clear(field);
    await user.type(field, 'Pedidos');
    await user.click(screen.getByRole('button', { name: 'Salvar nome' }));

    await user.click(await screen.findByRole('button', { name: 'Apagar Pedidos' }, WAIT));
    expect(await list()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Apagar quadro' }));
    expect(await screen.findByText('Nenhum quadro ainda', {}, WAIT)).toBeInTheDocument();
  });
});

describe('editor', { timeout: 30_000 }, () => {
  it('adiciona pela paleta, salva sozinho, desfaz e apaga pelo teclado', async () => {
    const { user, editor } = await openDemo();
    const before = (await demo()).document.nodes.length;

    await user.click(editor.getByRole('button', { name: 'Nuvem' }));
    await saved((b) => expect(b.document.nodes).toHaveLength(before + 1));

    await user.click(editor.getByRole('button', { name: 'Desfazer' }));
    await saved((b) => expect(b.document.nodes).toHaveLength(before));
    await user.click(editor.getByRole('button', { name: 'Refazer' }));
    await saved((b) => expect(b.document.nodes).toHaveLength(before + 1));

    await user.keyboard('{Control>}a{/Control}{Delete}');
    await saved((b) => expect(b.document).toEqual({ nodes: [], edges: [] }));
  });

  it('edita o texto com duplo clique, sem interpretar HTML', async () => {
    const { user, editor } = await openDemo();
    // O arrasto (d3) não entende o mousedown simulado; só o duplo clique interessa aqui.
    fireEvent.doubleClick(editor.getByText('API'));
    const field = await editor.findByRole('textbox', { name: 'Texto do elemento' });
    await user.clear(field);
    await user.type(field, '<b>API</b>{Enter}');

    expect(await editor.findByText('<b>API</b>')).toBeInTheDocument();
    await saved((b) => expect(b.document.nodes.map((n) => n.label)).toContain('<b>API</b>'));
  });

  it('avisa quando outra aba salvou antes e carrega a versão mais nova', async () => {
    const { user, editor } = await openDemo();
    const board = await demo();
    await api.put('/dev/boards/board-demo', {
      name: 'Da outra aba',
      document: board.document,
      version: board.version,
    });

    await user.click(editor.getByRole('button', { name: 'Caixa' }));
    await user.click(await screen.findByRole('button', { name: 'Carregar a mais nova' }, WAIT));
    await waitFor(
      () => expect(screen.getByRole('textbox', { name: 'Nome do quadro' })).toHaveValue('Da outra aba'),
      WAIT,
    );
  });

  it('salva o que falta ao voltar para a lista', async () => {
    const { user, editor } = await openDemo();
    await user.click(editor.getByRole('button', { name: 'Caixa' }));
    const count = (await demo()).document.nodes.length;
    await user.click(editor.getByRole('button', { name: 'Voltar aos quadros' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), WAIT);
    expect((await demo()).document.nodes).toHaveLength(count + 1);
  });
});
