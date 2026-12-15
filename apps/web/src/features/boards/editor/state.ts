/**
 * Estado do editor: os elementos do React Flow (com seleção e medidas) e o histórico do documento.
 * Um arrasto ou redimensionamento vira um passo só, gravado quando termina.
 */
import type { DevBoardDocument, DevBoardNodeType, PaletteColor } from '@ritmo/shared';
import type { Edge, EdgeChangeset, Node, NodeChangeset } from '@xyflow/react';
import { isFrame, NODE_KINDS, normalizeDocument } from '../convert';
import { createHistory, record, redo, undo, type History } from '../history';

export type FlowNode = Node<{ kind: DevBoardNodeType; label: string; color: PaletteColor }, 'board'>;
export type FlowEdge = Edge<{ label: string | null; dashed: boolean }, 'board'>;

export interface EditorState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  history: History;
  /** Ordem em que os elementos foram escolhidos (para ligá-los nessa ordem). */
  order: string[];
  /** O que cada moldura leva junto durante o arrasto. */
  carried: Record<string, string[]>;
}

export type EditorAction =
  | { type: 'nodeChanges'; changes: NodeChangeset<FlowNode> }
  | { type: 'edgeChanges'; changes: EdgeChangeset<FlowEdge> }
  | {
      type: 'edit';
      update: (document: DevBoardDocument) => DevBoardDocument;
      /** Passa a ser a seleção; omitido mantém a atual. */
      select?: { nodes?: string[]; edges?: string[] };
    }
  | { type: 'select'; nodes: string[]; edges: string[] }
  | { type: 'undo' }
  | { type: 'redo' };

export function toDocument(nodes: FlowNode[], edges: FlowEdge[]): DevBoardDocument {
  return normalizeDocument({
    nodes: nodes.map((node) => ({
      id: node.id,
      type: node.data.kind,
      x: node.position.x,
      y: node.position.y,
      width: node.width ?? node.measured?.width ?? NODE_KINDS[node.data.kind].width,
      height: node.height ?? node.measured?.height ?? NODE_KINDS[node.data.kind].height,
      label: node.data.label,
      color: node.data.color,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.data?.label ?? null,
      dashed: edge.data?.dashed ?? false,
    })),
  });
}

/** Molduras ficam atrás de tudo; as setas, entre elas e os demais elementos. */
const zOf = (kind: DevBoardNodeType) => (isFrame(kind) ? 0 : 2);

/** Reaproveita os objetos que não mudaram, para o React Flow não medir tudo de novo. */
function toFlow(
  document: DevBoardDocument,
  previous: { nodes: FlowNode[]; edges: FlowEdge[] },
  selected: { nodes: Set<string>; edges: Set<string> },
): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const oldNodes = new Map(previous.nodes.map((node) => [node.id, node]));
  const oldEdges = new Map(previous.edges.map((edge) => [edge.id, edge]));
  return {
    nodes: document.nodes.map((node) => {
      const old = oldNodes.get(node.id);
      const isSelected = selected.nodes.has(node.id);
      if (
        old &&
        !!old.selected === isSelected &&
        old.position.x === node.x &&
        old.position.y === node.y &&
        old.width === node.width &&
        old.height === node.height &&
        old.data.label === node.label &&
        old.data.color === node.color
      ) {
        return old;
      }
      return {
        ...old,
        id: node.id,
        type: 'board',
        position: { x: node.x, y: node.y },
        width: node.width,
        height: node.height,
        zIndex: zOf(node.type),
        selected: isSelected,
        data: { kind: node.type, label: node.label, color: node.color },
      };
    }),
    edges: document.edges.map((edge) => {
      const old = oldEdges.get(edge.id);
      return {
        ...old,
        id: edge.id,
        type: 'board',
        source: edge.source,
        target: edge.target,
        zIndex: 1,
        selected: selected.edges.has(edge.id),
        data: { label: edge.label, dashed: edge.dashed },
      };
    }),
  };
}

export function createEditorState(document: DevBoardDocument): EditorState {
  const normalized = normalizeDocument(document);
  const flow = toFlow(normalized, { nodes: [], edges: [] }, { nodes: new Set(), edges: new Set() });
  return { ...flow, history: createHistory(toDocument(flow.nodes, flow.edges)), order: [], carried: {} };
}

const selectedIds = (items: { id: string; selected?: boolean }[]) =>
  new Set(items.filter((item) => item.selected).map((item) => item.id));

function nextOrder(order: string[], nodes: FlowNode[]): string[] {
  const selected = selectedIds(nodes);
  const kept = order.filter((id) => selected.has(id));
  const added = [...selected].filter((id) => !kept.includes(id));
  return [...kept, ...added];
}

/** Elementos inteiramente dentro da moldura. */
function inside(frame: FlowNode, nodes: FlowNode[]): string[] {
  const right = frame.position.x + (frame.width ?? 0);
  const bottom = frame.position.y + (frame.height ?? 0);
  return nodes
    .filter(
      (node) =>
        node.id !== frame.id &&
        node.position.x >= frame.position.x &&
        node.position.y >= frame.position.y &&
        node.position.x + (node.width ?? 0) <= right &&
        node.position.y + (node.height ?? 0) <= bottom,
    )
    .map((node) => node.id);
}

/** Aplica as mudanças do React Flow, levando junto o que está dentro das molduras arrastadas. */
function applyNodeChanges(
  state: EditorState,
  changes: NodeChangeset<FlowNode>,
): Pick<EditorState, 'nodes' | 'carried'> {
  const before = new Map(state.nodes.map((node) => [node.id, node]));
  const moved = new Set(changes.getByType('position').map((change) => change.id));
  const resized = new Set(changes.getByType('dimensions').map((change) => change.id));
  const carried = { ...state.carried };
  let nodes = changes.applyTo(state.nodes);

  for (const change of changes.getByType('position')) {
    const frame = before.get(change.id);
    if (!frame || !isFrame(frame.data.kind) || !change.position || resized.has(change.id)) continue;
    if (frame.resizing) continue;
    const ids = carried[frame.id] ?? inside(frame, state.nodes);
    if (change.dragging) carried[frame.id] = ids;
    else delete carried[frame.id];
    const dx = change.position.x - frame.position.x;
    const dy = change.position.y - frame.position.y;
    if (dx === 0 && dy === 0) continue;
    const following = new Set(ids.filter((id) => !moved.has(id)));
    nodes = nodes.map((node) =>
      following.has(node.id)
        ? { ...node, position: { x: node.position.x + dx, y: node.position.y + dy } }
        : node,
    );
  }
  return { nodes, carried };
}

const inGesture = (nodes: FlowNode[]) => nodes.some((node) => node.dragging || node.resizing);

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'nodeChanges': {
      const { nodes, carried } = applyNodeChanges(state, action.changes);
      const changesDocument = [...action.changes].some(
        (change) => change.type !== 'select' && !(change.type === 'dimensions' && change.resizing === undefined),
      );
      const history =
        changesDocument && !inGesture(nodes)
          ? record(state.history, toDocument(nodes, state.edges))
          : state.history;
      return { ...state, nodes, carried, history, order: nextOrder(state.order, nodes) };
    }
    case 'edgeChanges': {
      const edges = action.changes.applyTo(state.edges);
      const changesDocument = [...action.changes].some((change) => change.type !== 'select');
      const history = changesDocument
        ? record(state.history, toDocument(state.nodes, edges))
        : state.history;
      return { ...state, edges, history };
    }
    case 'edit': {
      const current = toDocument(state.nodes, state.edges);
      const next = normalizeDocument(action.update(current));
      const selected = action.select
        ? { nodes: new Set(action.select.nodes), edges: new Set(action.select.edges) }
        : { nodes: selectedIds(state.nodes), edges: selectedIds(state.edges) };
      const flow = toFlow(next, state, selected);
      return {
        ...state,
        ...flow,
        history: record(state.history, next),
        order: action.select?.nodes ? [...action.select.nodes] : nextOrder(state.order, flow.nodes),
      };
    }
    case 'select': {
      const nodes = new Set(action.nodes);
      const edges = new Set(action.edges);
      return {
        ...state,
        nodes: state.nodes.map((node) =>
          !!node.selected === nodes.has(node.id) ? node : { ...node, selected: nodes.has(node.id) },
        ),
        edges: state.edges.map((edge) =>
          !!edge.selected === edges.has(edge.id) ? edge : { ...edge, selected: edges.has(edge.id) },
        ),
        order: [...action.nodes],
      };
    }
    case 'undo':
    case 'redo': {
      if (inGesture(state.nodes)) return state;
      const history = action.type === 'undo' ? undo(state.history) : redo(state.history);
      if (history === state.history) return state;
      const flow = toFlow(history.present, state, {
        nodes: selectedIds(state.nodes),
        edges: selectedIds(state.edges),
      });
      return { ...state, ...flow, history, carried: {}, order: nextOrder(state.order, flow.nodes) };
    }
  }
}
