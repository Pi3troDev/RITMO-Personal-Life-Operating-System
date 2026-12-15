/**
 * Quadros do Dev Space no modo demonstração: as mesmas regras da API, guardadas na memória do
 * navegador (somem ao recarregar).
 */
import {
  DEV_BOARD_LIMITS,
  devBoardCreateInputSchema,
  devBoardUpdateInputSchema,
  type DevBoard,
  type DevBoardSummary,
} from '@ritmo/shared';
import { delay, http, HttpResponse } from 'msw';
import { BOARD_TEMPLATES } from '@/features/boards/templates';

const PATH = '/api/v1/dev/boards';
const SESSION_KEY = 'ritmo:demo-session';

type StoredBoard = Omit<DevBoard, 'nodeCount'>;

function example(): StoredBoard {
  const at = new Date().toISOString();
  return {
    id: 'board-demo',
    name: 'Arquitetura com fila',
    version: 1,
    document: BOARD_TEMPLATES.find((t) => t.id === 'queue')!.create(),
    createdAt: at,
    updatedAt: at,
  };
}

const boards = new Map<string, StoredBoard>([['board-demo', example()]]);

/** Volta ao quadro de exemplo (usado nos testes). */
export function resetBoards() {
  boards.clear();
  boards.set('board-demo', example());
}

const summary = ({ document, ...board }: StoredBoard): DevBoardSummary => ({
  ...board,
  nodeCount: document.nodes.length,
});

const full = (board: StoredBoard): DevBoard => ({ ...summary(board), document: board.document });

const error = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message } }, { status });

const notFound = () => error(404, 'NOT_FOUND', 'Não encontramos este quadro.');

const invalid = (issues: { message: string }[]) =>
  error(400, 'VALIDATION', issues[0]?.message ?? 'Dados inválidos.');

/** Só responde com a sessão de demonstração aberta, depois de uma pequena espera. */
async function authorized(respond: () => Response | Promise<Response>) {
  await delay(120);
  let signedIn = false;
  try {
    signedIn = localStorage.getItem(SESSION_KEY) === '1';
  } catch {
    /* sem armazenamento, sem sessão */
  }
  return signedIn ? respond() : error(401, 'UNAUTHORIZED', 'Sua sessão expirou. Entre novamente.');
}

export const boardHandlers = [
  http.get(PATH, () =>
    authorized(() =>
      HttpResponse.json(
        [...boards.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(summary),
      ),
    ),
  ),
  http.get(`${PATH}/:id`, ({ params }) =>
    authorized(() => {
      const board = boards.get(String(params.id));
      return board ? HttpResponse.json(full(board)) : notFound();
    }),
  ),
  http.post(PATH, ({ request }) =>
    authorized(async () => {
      const parsed = devBoardCreateInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      if (boards.size >= DEV_BOARD_LIMITS.count) {
        return error(409, 'LIMIT', `Você chegou a ${DEV_BOARD_LIMITS.count} quadros.`);
      }
      const at = new Date().toISOString();
      const board: StoredBoard = {
        id: crypto.randomUUID(),
        name: parsed.data.name,
        version: 1,
        document: parsed.data.document ?? { nodes: [], edges: [] },
        createdAt: at,
        updatedAt: at,
      };
      boards.set(board.id, board);
      return HttpResponse.json(full(board), { status: 201 });
    }),
  ),
  http.put(`${PATH}/:id`, ({ request, params }) =>
    authorized(async () => {
      const parsed = devBoardUpdateInputSchema.safeParse(await request.json());
      if (!parsed.success) return invalid(parsed.error.issues);
      const board = boards.get(String(params.id));
      if (!board) return notFound();
      if (parsed.data.version !== board.version) {
        return error(409, 'CONFLICT', 'Este quadro foi salvo em outra aba. Recarregue para continuar.');
      }
      Object.assign(board, {
        name: parsed.data.name,
        document: parsed.data.document,
        version: board.version + 1,
        updatedAt: new Date().toISOString(),
      });
      return HttpResponse.json(full(board));
    }),
  ),
  http.delete(`${PATH}/:id`, ({ params }) =>
    authorized(() =>
      boards.delete(String(params.id)) ? new HttpResponse(null, { status: 204 }) : notFound(),
    ),
  ),
];
