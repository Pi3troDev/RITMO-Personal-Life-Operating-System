/**
 * Contas puras sobre o documento do quadro: limites, novos itens, duplicação e ligação.
 * Não depende do React Flow, para ser testada sozinha e não entrar no pedaço principal do app.
 */
import {
  DEV_BOARD_LIMITS,
  type DevBoardDocument,
  type DevBoardEdge,
  type DevBoardNode,
  type DevBoardNodeType,
  type PaletteColor,
} from '@ritmo/shared';

export interface NodeKind {
  label: string;
  /** Texto com que o elemento nasce. */
  text: string;
  width: number;
  height: number;
  color: PaletteColor;
}

/** Os tipos de elemento, na ordem da paleta. */
export const NODE_KINDS: Record<DevBoardNodeType, NodeKind> = {
  box: { label: 'Caixa', text: 'Etapa', width: 160, height: 72, color: 'jade' },
  diamond: { label: 'Decisão', text: 'Decisão?', width: 160, height: 110, color: 'amber' },
  circle: { label: 'Círculo', text: 'Início', width: 100, height: 100, color: 'green' },
  database: { label: 'Banco de dados', text: 'Banco', width: 130, height: 110, color: 'sky' },
  queue: { label: 'Fila', text: 'Fila', width: 180, height: 72, color: 'violet' },
  cloud: { label: 'Nuvem', text: 'Nuvem', width: 180, height: 110, color: 'sky' },
  note: { label: 'Nota', text: 'Anotação', width: 180, height: 150, color: 'amber' },
  text: { label: 'Texto', text: 'Texto', width: 180, height: 40, color: 'gray' },
  'frame-phone': { label: 'Tela de celular', text: 'Tela', width: 280, height: 560, color: 'gray' },
  'frame-browser': { label: 'Janela do navegador', text: 'Página', width: 600, height: 400, color: 'gray' },
  button: { label: 'Botão', text: 'Entrar', width: 150, height: 44, color: 'jade' },
  input: { label: 'Campo', text: 'E-mail', width: 220, height: 44, color: 'gray' },
};

export function isFrame(type: DevBoardNodeType): boolean {
  return type === 'frame-phone' || type === 'frame-browser';
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

const position = (value: number) => clamp(value, -DEV_BOARD_LIMITS.position, DEV_BOARD_LIMITS.position);
const size = (value: number) => clamp(value, DEV_BOARD_LIMITS.minSize, DEV_BOARD_LIMITS.maxSize);

/** Ajusta um elemento aos limites da API (posições e tamanhos inteiros). */
export function normalizeNode(node: DevBoardNode): DevBoardNode {
  return {
    id: node.id,
    type: node.type,
    x: position(node.x),
    y: position(node.y),
    width: size(node.width),
    height: size(node.height),
    label: node.label.slice(0, DEV_BOARD_LIMITS.nodeLabel),
    color: node.color,
  };
}

export function normalizeEdge(edge: DevBoardEdge): DevBoardEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label ? edge.label.slice(0, DEV_BOARD_LIMITS.edgeLabel) : null,
    dashed: edge.dashed,
  };
}

/** O documento pronto para guardar; setas soltas são descartadas. */
export function normalizeDocument(document: DevBoardDocument): DevBoardDocument {
  const nodes = document.nodes.map(normalizeNode);
  const ids = new Set(nodes.map((node) => node.id));
  return {
    nodes,
    edges: document.edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map(normalizeEdge),
  };
}

export function sameDocument(a: DevBoardDocument, b: DevBoardDocument): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

export function documentBytes(document: DevBoardDocument): number {
  return new TextEncoder().encode(JSON.stringify(document)).length;
}

/** Não usa `randomUUID`, que não existe em página sem HTTPS (celular na rede local). */
export function newItemId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Um elemento novo com o canto superior esquerdo centrado em `center`. */
export function createNode(type: DevBoardNodeType, center: { x: number; y: number }): DevBoardNode {
  const kind = NODE_KINDS[type];
  return normalizeNode({
    id: newItemId(),
    type,
    x: center.x - kind.width / 2,
    y: center.y - kind.height / 2,
    width: kind.width,
    height: kind.height,
    label: kind.text,
    color: kind.color,
  });
}

/** Folga deixada em volta de um elemento novo. */
const SPACING = 20;

/**
 * A posição livre mais próxima da que o elemento pediu, sem cobrir nenhum outro. Testa a altura
 * pedida e as logo acima e abaixo de cada elemento; em cada uma, o horizontal livre mais perto.
 */
export function freeSpot(
  others: DevBoardNode[],
  node: Pick<DevBoardNode, 'x' | 'y' | 'width' | 'height'>,
): { x: number; y: number } {
  const { width, height } = node;
  const rows = [
    node.y,
    ...others.flatMap((o) => [o.y - height - SPACING, o.y + o.height + SPACING]),
  ].sort((a, b) => Math.abs(a - node.y) - Math.abs(b - node.y));

  let best = { x: node.x, y: node.y };
  let bestDistance = Infinity;
  for (const y of rows) {
    // As alturas vêm da mais próxima para a mais distante: daqui em diante nada melhora.
    if (Math.abs(y - node.y) >= bestDistance) break;
    // Faixas horizontais ocupadas nesta altura, já juntando as que se encostam.
    const taken = others
      .filter((o) => y < o.y + o.height + SPACING && y + height + SPACING > o.y)
      .map((o) => [o.x - width - SPACING, o.x + o.width + SPACING] as [number, number])
      .sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [];
    for (const [start, end] of taken) {
      const last = merged.at(-1);
      if (last && start < last[1]) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
    }
    const hit = merged.find(([start, end]) => node.x > start && node.x < end);
    const x = !hit ? node.x : node.x - hit[0] <= hit[1] - node.x ? hit[0] : hit[1];
    const distance = Math.hypot(x - node.x, y - node.y);
    if (distance < bestDistance) {
      best = { x, y };
      bestDistance = distance;
    }
  }
  // Na grade de 10, como no arrasto (o arredondamento cabe dentro da folga).
  return { x: position(Math.round(best.x / 10) * 10), y: position(Math.round(best.y / 10) * 10) };
}

/**
 * Copia os elementos escolhidos (e as setas entre eles) com novos identificadores, deslocados.
 * Para aí quando os limites acabam.
 */
export function copyItems(
  source: DevBoardDocument,
  target: DevBoardDocument,
  nodeIds: ReadonlySet<string>,
  offset = 24,
): { document: DevBoardDocument; nodeIds: string[] } {
  const ids = new Map<string, string>();
  const room = DEV_BOARD_LIMITS.nodes - target.nodes.length;
  const nodes = source.nodes
    .filter((node) => nodeIds.has(node.id))
    .slice(0, Math.max(0, room))
    .map((node) => {
      const id = newItemId();
      ids.set(node.id, id);
      return normalizeNode({ ...node, id, x: node.x + offset, y: node.y + offset });
    });
  const edges = source.edges
    .filter((edge) => ids.has(edge.source) && ids.has(edge.target))
    .slice(0, Math.max(0, DEV_BOARD_LIMITS.edges - target.edges.length))
    .map((edge) => ({
      ...edge,
      id: newItemId(),
      source: ids.get(edge.source)!,
      target: ids.get(edge.target)!,
    }));
  return {
    document: { nodes: [...target.nodes, ...nodes], edges: [...target.edges, ...edges] },
    nodeIds: nodes.map((node) => node.id),
  };
}

/** Liga os elementos na ordem dada; ignora ligação consigo mesmo e setas repetidas. */
export function connectChain(document: DevBoardDocument, order: string[]): DevBoardDocument {
  const known = new Set(document.nodes.map((node) => node.id));
  const edges = [...document.edges];
  for (let i = 1; i < order.length; i++) {
    const source = order[i - 1]!;
    const target = order[i]!;
    if (edges.length >= DEV_BOARD_LIMITS.edges) break;
    if (source === target || !known.has(source) || !known.has(target)) continue;
    if (edges.some((e) => e.source === source && e.target === target)) continue;
    edges.push({ id: newItemId(), source, target, label: null, dashed: false });
  }
  return edges.length === document.edges.length ? document : { nodes: document.nodes, edges };
}

/** Apaga elementos e setas; as setas presas a um elemento apagado vão junto. */
export function removeItems(
  document: DevBoardDocument,
  nodeIds: ReadonlySet<string>,
  edgeIds: ReadonlySet<string>,
): DevBoardDocument {
  return {
    nodes: document.nodes.filter((n) => !nodeIds.has(n.id)),
    edges: document.edges.filter(
      (e) => !edgeIds.has(e.id) && !nodeIds.has(e.source) && !nodeIds.has(e.target),
    ),
  };
}

/** O retângulo que envolve todos os elementos (para exportar a imagem). */
export function documentBounds(nodes: DevBoardNode[]) {
  if (nodes.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const x = Math.min(...nodes.map((n) => n.x));
  const y = Math.min(...nodes.map((n) => n.y));
  return {
    x,
    y,
    width: Math.max(...nodes.map((n) => n.x + n.width)) - x,
    height: Math.max(...nodes.map((n) => n.y + n.height)) - y,
  };
}
