/** Modelos para começar um quadro. Cada chamada gera identificadores novos. */
import type { DevBoardDocument, DevBoardEdge, DevBoardNode, DevBoardNodeType, PaletteColor } from '@ritmo/shared';
import { NODE_KINDS, newItemId } from './convert';

type Box = [type: DevBoardNodeType, x: number, y: number, label: string, extra?: Extra];
interface Extra {
  width?: number;
  height?: number;
  color?: PaletteColor;
}
type Link = [from: number, to: number, label?: string, dashed?: boolean];

function build(boxes: Box[], links: Link[] = []): DevBoardDocument {
  const nodes: DevBoardNode[] = boxes.map(([type, x, y, label, extra]) => {
    const kind = NODE_KINDS[type];
    return {
      id: newItemId(),
      type,
      x,
      y,
      width: extra?.width ?? kind.width,
      height: extra?.height ?? kind.height,
      label,
      color: extra?.color ?? kind.color,
    };
  });
  const edges: DevBoardEdge[] = links.map(([from, to, label, dashed]) => ({
    id: newItemId(),
    source: nodes[from]!.id,
    target: nodes[to]!.id,
    label: label ?? null,
    dashed: dashed ?? false,
  }));
  return { nodes, edges };
}

function queueArchitecture(): DevBoardDocument {
  return build(
    [
      ['box', 0, 114, 'App ou site', { color: 'gray' }],
      ['box', 260, 114, 'API'],
      ['queue', 530, 114, 'Fila (SQS)'],
      ['box', 820, 114, 'Lambda\nprocessa a mensagem', { width: 200, color: 'coral' }],
      ['database', 1130, 95, 'Banco de dados'],
      ['queue', 530, 290, 'Fila de erros (DLQ)', { color: 'coral' }],
      [
        'note',
        820,
        290,
        'A API responde na hora e o trabalho pesado fica na fila. Se a Lambda falhar várias vezes, a mensagem vai para a fila de erros.',
        { width: 220, height: 160 },
      ],
    ],
    [
      [0, 1, 'HTTPS'],
      [1, 2, 'envia'],
      [2, 3, 'dispara'],
      [3, 4, 'grava'],
      [2, 5, 'falhou', true],
    ],
  );
}

function loginFlow(): DevBoardDocument {
  return build(
    [
      ['circle', 110, 0, 'Início'],
      ['box', 80, 170, 'Digita e-mail e senha'],
      ['diamond', 80, 320, 'Dados corretos?'],
      ['box', 80, 520, 'Cria a sessão\n(token)', { height: 84 }],
      ['circle', 110, 690, 'Meu Dia'],
      ['box', 360, 339, 'Mostra o erro', { color: 'coral' }],
      [
        'note',
        -200,
        320,
        'Não dizer se foi o e-mail ou a senha que errou. Limitar tentativas.',
        { width: 200, height: 130 },
      ],
    ],
    [
      [0, 1],
      [1, 2, 'enviar'],
      [2, 3, 'sim'],
      [3, 4],
      [2, 5, 'não'],
      [5, 1, 'tentar de novo', true],
    ],
  );
}

function phoneApp(): DevBoardDocument {
  return build(
    [
      ['frame-phone', 0, 0, 'Entrar'],
      ['text', 30, 90, 'Bem-vindo de volta', { width: 220 }],
      ['input', 30, 170, 'E-mail'],
      ['input', 30, 230, 'Senha'],
      ['button', 65, 310, 'Entrar'],
      ['text', 30, 370, 'Esqueci minha senha', { width: 220 }],
      ['frame-phone', 420, 0, 'Início'],
      ['text', 450, 70, 'Olá! Hoje você tem:', { width: 220 }],
      ['box', 450, 140, 'Tarefas do dia', { width: 220 }],
      ['box', 450, 228, 'Hábitos', { width: 220, color: 'violet' }],
      ['box', 450, 316, 'Agenda', { width: 220, color: 'sky' }],
      ['button', 485, 480, 'Nova tarefa'],
    ],
    [[4, 6, 'login certo']],
  );
}

export const BOARD_TEMPLATES = [
  {
    id: 'blank',
    name: 'Em branco',
    suggestedName: 'Novo quadro',
    description: 'Comece do zero.',
    create: (): DevBoardDocument => ({ nodes: [], edges: [] }),
  },
  {
    id: 'queue',
    name: 'Arquitetura com fila',
    suggestedName: 'Arquitetura com fila',
    description: 'API, fila SQS, Lambda e banco de dados.',
    create: queueArchitecture,
  },
  {
    id: 'login',
    name: 'Fluxo de login',
    suggestedName: 'Fluxo de login',
    description: 'Do formulário à sessão, com o caminho do erro.',
    create: loginFlow,
  },
  {
    id: 'phone',
    name: 'App no celular',
    suggestedName: 'App no celular',
    description: 'Duas telas com campos e botões.',
    create: phoneApp,
  },
] as const;

export type BoardTemplate = (typeof BOARD_TEMPLATES)[number];
