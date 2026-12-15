/**
 * O editor do quadro, em tela cheia. É o único ponto que carrega o React Flow: fica em um pedaço
 * separado do app (import dinâmico em `boards-view.tsx`).
 */
import '@xyflow/react/dist/style.css';
import './editor.css';

import {
  DEV_BOARD_LIMITS,
  type DevBoard,
  type DevBoardNode,
  type DevBoardNodeType,
  type PaletteColor,
} from '@ritmo/shared';
import { useQueryClient } from '@tanstack/react-query';
import {
  Background,
  ConnectionMode,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type FinalConnectionState,
} from '@xyflow/react';
import { Dialog as Primitive } from 'radix-ui';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type DragEvent } from 'react';
import { toast } from 'sonner';
import { PALETTE } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-error';
import { errorMessage } from '@/lib/http';
import { fetchBoard, refreshBoardList, trackSave, updateBoard, useBoard } from '../api';
import {
  connectChain,
  copyItems,
  createNode,
  documentBytes,
  freeSpot,
  removeItems,
} from '../convert';
import { EditorFrame } from '../editor-frame';
import { createSaver, type SaverState } from '../saver';
import { EditorContext, type EditorContextValue } from './context';
import { ConflictDialog, HelpDialog, LeaveDialog } from './dialogs';
import { BoardEdgeView } from './edge';
import { exportPng } from './export-png';
import { BoardNodeView } from './nodes';
import { DRAG_TYPE, Palette } from './palette';
import { SelectionBar } from './selection-bar';
import { createEditorState, editorReducer, toDocument, type FlowEdge, type FlowNode } from './state';
import { Toolbar } from './toolbar';

const SNAP: [number, number] = [10, 10];
// Margem em porcentagem: no React Flow 13 um número puro é lido como pixels.
const FIT = { padding: '8%', maxZoom: 1 } as const;
const nodeTypes = { board: BoardNodeView };
const edgeTypes = { board: BoardEdgeView };

const ARIA = {
  'node.a11yDescription.default':
    'Enter ou espaço seleciona o elemento; as setas do teclado o movem; Delete apaga; F2 edita o texto.',
  'node.a11yDescription.keyboardDisabled': 'Enter ou espaço seleciona o elemento.',
  'node.a11yDescription.ariaLiveMessage': ({ x, y }: { x: number; y: number }) =>
    `Elemento movido para x ${x}, y ${y}.`,
  'edge.a11yDescription.default': 'Enter ou espaço seleciona a seta; Delete apaga.',
  'minimap.ariaLabel': 'Mapa do quadro',
  'handle.ariaLabel': 'Ponto de ligação',
};

export default function BoardEditor({ boardId, onClose }: { boardId: string; onClose: () => void }) {
  const board = useBoard(boardId);
  const [generation, setGeneration] = useState(0);

  if (board.isPending) {
    return (
      <EditorFrame onClose={onClose}>
        <Skeleton className="h-64 w-full max-w-2xl" />
        <p role="status" className="text-sm text-muted-foreground">
          Abrindo o quadro…
        </p>
      </EditorFrame>
    );
  }
  if (!board.data) {
    return (
      <EditorFrame onClose={onClose}>
        <p role="alert" className="max-w-sm text-center text-sm">
          {errorMessage(board.error)}
        </p>
        <Button onClick={() => void board.refetch()}>Tentar novamente</Button>
      </EditorFrame>
    );
  }

  return (
    <ReactFlowProvider key={`${boardId}:${generation}`}>
      <Editor
        board={board.data}
        onClose={onClose}
        onReload={async () => {
          const result = await board.refetch();
          if (result.isError) toast.error(errorMessage(result.error));
          else setGeneration((current) => current + 1);
        }}
      />
    </ReactFlowProvider>
  );
}

const isSmallScreen = () => window.matchMedia?.('(max-width: 767px)').matches ?? false;

/** Onde se digita: os atalhos do quadro não valem ali. */
function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  return target instanceof HTMLInputElement && !['radio', 'checkbox'].includes(target.type);
}

interface EditorProps {
  board: DevBoard;
  onClose: () => void;
  onReload: () => Promise<void>;
}

interface Clipboard {
  document: ReturnType<typeof toDocument>;
  ids: Set<string>;
  times: number;
}

function Editor({ board, onClose, onReload }: EditorProps) {
  const client = useQueryClient();
  const flow = useReactFlow<FlowNode, FlowEdge>();
  const [state, dispatch] = useReducer(editorReducer, board.document, createEditorState);
  const [name, setName] = useState(board.name);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editable, setEditable] = useState(() => !isSmallScreen());
  const [dialog, setDialog] = useState<'help' | 'leave' | null>(null);
  const [saveState, setSaveState] = useState<SaverState>({ status: 'saved', error: null });
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const clipboard = useRef<Clipboard | null>(null);
  /** A pessoa já arrastou ou deu zoom na vista? Enquanto não, ela acompanha o tamanho da tela. */
  const viewTouched = useRef(false);

  // Girar o celular ou redimensionar a janela mantém o quadro inteiro à vista.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let size = '';
    let frame = 0;
    const observer = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
      const resized = size !== '' && size !== next;
      size = next;
      if (!resized || viewTouched.current) return;
      // Um quadro depois, quando o React Flow já conhece o tamanho novo.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => void flow.fitView(FIT));
    });
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [flow]);

  const [saver] = useState(() =>
    createSaver({
      initial: { name: board.name, document: state.history.present, version: board.version },
      onChange: setSaveState,
      save: async (payload) => {
        if (documentBytes(payload.document) > DEV_BOARD_LIMITS.documentBytes) {
          throw new ApiError(400, 'TOO_LARGE', 'O quadro passou de 500 KB. Apague elementos ou textos.');
        }
        return updateBoard(board.id, payload);
      },
    }),
  );

  const present = state.history.present;
  useEffect(() => {
    saver.update({ name, document: present });
  }, [saver, name, present]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saver.isDirty()) event.preventDefault();
    };
    const save = () => void saver.flush();
    const onHidden = () => (document.visibilityState === 'hidden' ? save() : undefined);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('online', save);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('online', save);
      document.removeEventListener('visibilitychange', onHidden);
      // Fechando o editor (inclusive pelo "voltar" do navegador): manda o que falta.
      const saving = saver.flush();
      trackSave(board.id, saving);
      void saving.then(() => refreshBoardList(client));
    };
  }, [saver, board.id, client]);

  const selectedNodes = state.nodes.filter((node) => node.selected);
  const selectedEdges = state.edges.filter((edge) => edge.selected);
  const nodeIds = () => new Set(selectedNodes.map((node) => node.id));
  const edgeIds = () => new Set(selectedEdges.map((edge) => edge.id));

  /** Se o elemento novo ficou fora da vista, leva a vista até ele (sem mudar o zoom). */
  function reveal(node: DevBoardNode, view: DOMRect) {
    // Sem tamanho (aba escondida) não há vista para mover.
    if (view.width === 0 || view.height === 0) return;
    const from = flow.screenToFlowPosition({ x: view.left, y: view.top }, { snapToGrid: false });
    const to = flow.screenToFlowPosition({ x: view.right, y: view.bottom }, { snapToGrid: false });
    const right = node.x + node.width;
    const bottom = node.y + node.height;
    if (node.x >= from.x && node.y >= from.y && right <= to.x && bottom <= to.y) return;
    void flow.setCenter(node.x + node.width / 2, node.y + node.height / 2, {
      zoom: flow.getZoom(),
      duration: 200,
    });
  }

  function addNode(type: DevBoardNodeType, screen?: { x: number; y: number }) {
    if (state.nodes.length >= DEV_BOARD_LIMITS.nodes) {
      toast.error(`O quadro aceita até ${DEV_BOARD_LIMITS.nodes} elementos.`);
      return;
    }
    const box = canvasRef.current!.getBoundingClientRect();
    let node = createNode(
      type,
      flow.screenToFlowPosition(screen ?? { x: box.x + box.width / 2, y: box.y + box.height / 2 }),
    );
    // Arrastado, fica onde a pessoa soltou; pelo clique, vai para o espaço livre mais perto do meio.
    if (!screen) {
      node = { ...node, ...freeSpot(toDocument(state.nodes, state.edges).nodes, node) };
      reveal(node, box);
    }
    dispatch({
      type: 'edit',
      update: (doc) => ({ ...doc, nodes: [...doc.nodes, node] }),
      select: { nodes: [node.id], edges: [] },
    });
  }

  function remove() {
    const nodes = nodeIds();
    const edges = edgeIds();
    if (nodes.size === 0 && edges.size === 0) return;
    dispatch({ type: 'edit', update: (doc) => removeItems(doc, nodes, edges) });
    rootRef.current?.focus();
  }

  function paste(source: ReturnType<typeof toDocument>, ids: Set<string>, offset: number) {
    const current = toDocument(state.nodes, state.edges);
    const { document: next, nodeIds: created } = copyItems(source, current, ids, offset);
    if (created.length === 0) {
      toast.error(`O quadro aceita até ${DEV_BOARD_LIMITS.nodes} elementos.`);
      return;
    }
    dispatch({ type: 'edit', update: () => next, select: { nodes: created, edges: [] } });
  }

  const duplicate = () => {
    if (selectedNodes.length > 0) paste(toDocument(state.nodes, state.edges), nodeIds(), 24);
  };

  const link = (order: string[]) => dispatch({ type: 'edit', update: (doc) => connectChain(doc, order) });

  const setColor = (color: PaletteColor) => {
    const ids = nodeIds();
    dispatch({
      type: 'edit',
      update: (doc) => ({ ...doc, nodes: doc.nodes.map((n) => (ids.has(n.id) ? { ...n, color } : n)) }),
    });
  };

  const setDashed = (dashed: boolean) => {
    const ids = edgeIds();
    dispatch({
      type: 'edit',
      update: (doc) => ({ ...doc, edges: doc.edges.map((e) => (ids.has(e.id) ? { ...e, dashed } : e)) }),
    });
  };

  const reverse = () => {
    const ids = edgeIds();
    dispatch({
      type: 'edit',
      update: (doc) => ({
        ...doc,
        edges: doc.edges.map((e) => (ids.has(e.id) ? { ...e, source: e.target, target: e.source } : e)),
      }),
    });
  };

  const select = useCallback(
    (nodes: string[], edges: string[]) => dispatch({ type: 'select', nodes, edges }),
    [],
  );

  const context = useMemo<EditorContextValue>(
    () => ({
      editable,
      editingId,
      startEditing: setEditingId,
      stopEditing: () => setEditingId(null),
      commitNodeLabel: (id, label) => {
        setEditingId(null);
        dispatch({
          type: 'edit',
          update: (doc) => ({ ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, label } : n)) }),
        });
      },
      commitEdgeLabel: (id, label) => {
        setEditingId(null);
        dispatch({
          type: 'edit',
          update: (doc) => ({
            ...doc,
            edges: doc.edges.map((e) => (e.id === id ? { ...e, label: label.trim() || null } : e)),
          }),
        });
      },
      select,
    }),
    [editable, editingId, select],
  );

  async function download() {
    const viewport = canvasRef.current?.querySelector<HTMLElement>('.react-flow__viewport');
    if (!viewport || present.nodes.length === 0) {
      toast.error('Adicione algo ao quadro antes de exportar.');
      return;
    }
    select([], []);
    // Espera a tela redesenhar sem os destaques de seleção.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    try {
      await exportPng(viewport, present.nodes, name, getComputedStyle(rootRef.current!).backgroundColor);
    } catch {
      toast.error('Não foi possível gerar a imagem.');
    }
  }

  async function close() {
    await saver.flush();
    if (saver.isDirty()) setDialog('leave');
    else onClose();
  }

  async function overwrite() {
    try {
      const latest = await fetchBoard(board.id);
      await saver.overwrite(latest.version);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    // Um diálogo aberto por cima (ajuda, confirmação, atalhos do app) fica com o teclado.
    const owner = target.closest?.('[role="dialog"]');
    if ((owner && owner !== rootRef.current) || dialog || saveState.status === 'conflict') return;
    if (isTyping(target)) return;
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };

    if (command && key === 's') return run(() => void saver.flush());
    if (command && key === 'a') {
      return run(() =>
        select(
          state.nodes.map((n) => n.id),
          state.edges.map((e) => e.id),
        ),
      );
    }
    if (!command && key === 'escape') return run(() => select([], []));
    if (!command && (key === '+' || key === '=')) return run(() => void flow.zoomIn());
    if (!command && key === '-') return run(() => void flow.zoomOut());
    if (!command && key === '0') return run(() => void flow.fitView(FIT));
    if (!command && key === '?') return run(() => setDialog('help'));
    if (!editable) return;

    if (command && key === 'z') return run(() => dispatch({ type: event.shiftKey ? 'redo' : 'undo' }));
    if (command && key === 'y') return run(() => dispatch({ type: 'redo' }));
    if (command && key === 'd') return run(duplicate);
    if (command && key === 'c' && selectedNodes.length > 0) {
      clipboard.current = { document: toDocument(state.nodes, state.edges), ids: nodeIds(), times: 0 };
      return;
    }
    if (command && key === 'v') {
      const copied = clipboard.current;
      if (copied) run(() => paste(copied.document, copied.ids, 24 * ++copied.times));
      return;
    }
    if (command || event.altKey) return;
    if (key === 'delete' || key === 'backspace') return run(remove);
    if (key === 'l' && state.order.length > 1) return run(() => link(state.order));
    const selected = [...selectedNodes, ...selectedEdges];
    const only = selected.length === 1 ? selected[0] : undefined;
    // Em um botão, Enter continua acionando o botão.
    if (only && (key === 'f2' || (key === 'enter' && !target.closest?.('button')))) {
      return run(() => setEditingId(only.id));
    }
  }

  const keyHandler = useRef(onKeyDown);
  useEffect(() => {
    keyHandler.current = onKeyDown;
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandler.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  function onConnect({ source, target }: Connection) {
    link([source, target]);
  }

  /** Soltar a seta em cima do elemento (e não só no ponto) também liga. */
  function onConnectEnd(event: MouseEvent | TouchEvent, connection: FinalConnectionState) {
    if (connection.isValid || !connection.fromNode) return;
    const point = 'changedTouches' in event ? event.changedTouches[0] : event;
    if (!point) return;
    const id = document
      .elementFromPoint(point.clientX, point.clientY)
      ?.closest('.react-flow__node')
      ?.getAttribute('data-id');
    if (id) link([connection.fromNode.id, id]);
  }

  function onDrop(event: DragEvent) {
    const type = event.dataTransfer.getData(DRAG_TYPE) as DevBoardNodeType;
    if (!type) return;
    event.preventDefault();
    addNode(type, { x: event.clientX, y: event.clientY });
  }

  return (
    <Primitive.Root open>
      <Primitive.Portal>
        <Primitive.Content
          ref={rootRef}
          tabIndex={-1}
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          className="fixed inset-0 z-40 flex h-dvh flex-col bg-background text-foreground outline-none"
        >
          <Primitive.Title className="sr-only">Editor do quadro {name}</Primitive.Title>
          <Toolbar
            name={name}
            onRename={setName}
            save={saveState}
            onRetry={() => void saver.flush()}
            editable={editable}
            onToggleEditable={() => {
              setEditingId(null);
              setEditable((current) => !current);
            }}
            canUndo={state.history.past.length > 0}
            canRedo={state.history.future.length > 0}
            onUndo={() => dispatch({ type: 'undo' })}
            onRedo={() => dispatch({ type: 'redo' })}
            onFit={() => void flow.fitView(FIT)}
            onExport={() => void download()}
            onHelp={() => setDialog('help')}
            onClose={() => void close()}
          />

          <EditorContext.Provider value={context}>
            <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
              {editable ? <Palette onAdd={addNode} /> : null}
              <div
                ref={canvasRef}
                className="board-canvas relative min-h-0 min-w-0 flex-1"
                data-editable={editable}
                onDragOver={(event) => {
                  if (editable && event.dataTransfer.types.includes(DRAG_TYPE)) event.preventDefault();
                }}
                onDrop={onDrop}
              >
                <ReactFlow<FlowNode, FlowEdge>
                  nodes={state.nodes}
                  edges={state.edges}
                  onNodesChange={(changes) => dispatch({ type: 'nodeChanges', changes })}
                  onEdgesChange={(changes) => dispatch({ type: 'edgeChanges', changes })}
                  nodeTypes={nodeTypes}
                  edgeTypes={edgeTypes}
                  onConnect={onConnect}
                  onConnectEnd={onConnectEnd}
                  onNodeDoubleClick={(_event, node) => (editable ? setEditingId(node.id) : undefined)}
                  onEdgeDoubleClick={(_event, edge) => (editable ? setEditingId(edge.id) : undefined)}
                  connectionMode={ConnectionMode.Loose}
                  nodesDraggable={editable}
                  nodesConnectable={editable}
                  deleteKeyCode={null}
                  elevateNodesOnSelect={false}
                  elevateEdgesOnSelect={false}
                  zoomOnDoubleClick={false}
                  snapToGrid
                  snapGrid={SNAP}
                  minZoom={0.1}
                  maxZoom={4}
                  fitView
                  fitViewOptions={FIT}
                  onMoveStart={(event) => {
                    // Movimentos feitos pelo código chegam sem evento.
                    if (event) viewTouched.current = true;
                  }}
                  ariaLabelConfig={ARIA}
                  aria-label="Área de desenho"
                >
                  <Background gap={20} size={1.5} />
                  <MiniMap
                    pannable
                    zoomable
                    className="max-md:hidden"
                    nodeColor={(node: FlowNode) => PALETTE[node.data.color].value}
                  />
                  {editable && (selectedNodes.length > 0 || selectedEdges.length > 0) ? (
                    <Panel position="top-center">
                      <SelectionBar
                        nodes={selectedNodes}
                        edges={selectedEdges}
                        onColor={setColor}
                        onEditText={setEditingId}
                        onLink={() => link(state.order)}
                        onDashed={setDashed}
                        onReverse={reverse}
                        onDuplicate={duplicate}
                        onRemove={remove}
                      />
                    </Panel>
                  ) : null}
                  {state.nodes.length === 0 ? (
                    <Panel position="top-center" className="pointer-events-none">
                      <p className="mt-16 max-w-xs text-center text-sm text-muted-foreground">
                        {editable
                          ? 'Quadro vazio. Clique em um elemento da paleta ou arraste-o para cá.'
                          : 'Quadro vazio.'}
                      </p>
                    </Panel>
                  ) : null}
                </ReactFlow>
              </div>
            </div>
          </EditorContext.Provider>

          {saveState.status === 'conflict' ? (
            <ConflictDialog onReload={onReload} onOverwrite={overwrite} />
          ) : null}
          {dialog === 'help' ? <HelpDialog onClose={() => setDialog(null)} /> : null}
          {dialog === 'leave' ? (
            <LeaveDialog error={saveState.error} onStay={() => setDialog(null)} onLeave={onClose} />
          ) : null}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
