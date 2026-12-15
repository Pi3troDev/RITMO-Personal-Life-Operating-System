import type { DevBoardDocument, DevBoardNode } from '@ritmo/shared';
import { NodeChangeset, type NodeChange } from '@xyflow/react';
import { describe, expect, it } from 'vitest';
import { createHistory, record, redo, undo } from '../history';
import { exportFrame, fileName } from './export-png';
import { anchors } from './geometry';
import { createEditorState, editorReducer, toDocument, type EditorState, type FlowNode } from './state';

const node = (id: string, x: number, extra: Partial<DevBoardNode> = {}): DevBoardNode => ({
  id,
  type: 'box',
  x,
  y: 0,
  width: 100,
  height: 60,
  label: id,
  color: 'jade',
  ...extra,
});

const change = (state: EditorState, ...changes: NodeChange<FlowNode>[]) =>
  editorReducer(state, { type: 'nodeChanges', changes: new NodeChangeset<FlowNode>(changes) });

const moveTo = (id: string, x: number, dragging: boolean): NodeChange<FlowNode> => ({
  type: 'position',
  id,
  position: { x, y: 0 },
  dragging,
});

const xs = (state: EditorState) => state.history.present.nodes.map((n) => n.x);

describe('desfazer e refazer', () => {
  const a: DevBoardDocument = { nodes: [node('a', 0)], edges: [] };
  const b: DevBoardDocument = { nodes: [node('a', 50)], edges: [] };

  it('volta, avança e esquece o futuro depois de uma mudança nova', () => {
    let history = record(createHistory(a), b);
    history = undo(history);
    expect(history.present).toBe(a);
    expect(redo(history).present).toBe(b);
    expect(record(history, { nodes: [], edges: [] }).future).toHaveLength(0);
  });

  it('ignora o que não muda o desenho', () => {
    const history = createHistory(a);
    expect(record(history, structuredClone(a))).toBe(history);
    expect(undo(history)).toBe(history);
    expect(redo(history)).toBe(history);
  });
});

describe('estado do editor', () => {
  it('abrir não cria histórico', () => {
    const state = createEditorState({ nodes: [node('a', 0.4)], edges: [] });
    expect(state.history.past).toHaveLength(0);
    expect(toDocument(state.nodes, state.edges)).toEqual(state.history.present);
  });

  it('um arrasto inteiro vira um passo só', () => {
    let state = createEditorState({ nodes: [node('a', 0)], edges: [] });
    state = change(state, moveTo('a', 40, true));
    state = change(state, moveTo('a', 90, true));
    expect(state.history.past).toHaveLength(0);
    state = change(state, moveTo('a', 90, false));
    expect(state.history.past).toHaveLength(1);
    expect(xs(state)).toEqual([90]);

    state = editorReducer(state, { type: 'undo' });
    expect(state.nodes[0]!.position.x).toBe(0);
    state = editorReducer(state, { type: 'redo' });
    expect(state.nodes[0]!.position.x).toBe(90);
  });

  it('selecionar e medir não entram no histórico; redimensionar entra ao terminar', () => {
    let state = createEditorState({ nodes: [node('a', 0)], edges: [] });
    state = change(state, { type: 'select', id: 'a', selected: true });
    state = change(state, { type: 'dimensions', id: 'a', dimensions: { width: 100, height: 60 } });
    expect(state.history.past).toHaveLength(0);
    state = change(state, {
      type: 'dimensions',
      id: 'a',
      dimensions: { width: 200, height: 80 },
      resizing: true,
      setAttributes: true,
    });
    expect(state.history.past).toHaveLength(0);
    state = change(state, { type: 'dimensions', id: 'a', resizing: false });
    expect(state.history.present.nodes[0]).toMatchObject({ width: 200, height: 80 });
    expect(state.history.past).toHaveLength(1);
  });

  it('a moldura leva o que está dentro, e não o que ela só atravessa', () => {
    const frame = node('tela', 0, { type: 'frame-phone', width: 300, height: 500 });
    let state = createEditorState({
      nodes: [frame, node('dentro', 20), node('fora', 600)],
      edges: [],
    });
    state = change(state, moveTo('tela', 400, true));
    state = change(state, moveTo('tela', 600, true));
    state = change(state, moveTo('tela', 1000, false));
    expect(xs(state)).toEqual([1000, 1020, 600]);
    expect(state.carried).toEqual({});
  });

  it('guarda a ordem da seleção para ligar os elementos', () => {
    let state = createEditorState({ nodes: [node('a', 0), node('b', 200)], edges: [] });
    state = change(state, { type: 'select', id: 'b', selected: true });
    state = change(state, { type: 'select', id: 'a', selected: true });
    expect(state.order).toEqual(['b', 'a']);
  });
});

describe('setas e imagem', () => {
  it('sai pelo lado virado para o outro elemento', () => {
    const rect = { x: 0, y: 0, width: 100, height: 60 };
    const [start, end] = anchors(rect, { ...rect, x: 300 });
    expect(start).toEqual({ x: 100, y: 30, side: 'right' });
    expect(end).toEqual({ x: 300, y: 30, side: 'left' });
    expect(anchors(rect, { ...rect, y: -300 })[0].side).toBe('top');
  });

  it('a imagem cabe no limite do navegador e o nome vira nome de arquivo', () => {
    expect(exportFrame([node('a', 10)])).toMatchObject({ width: 180, height: 140 });
    const huge = exportFrame([node('a', 0), node('b', 20000)]);
    expect(huge.width).toBeLessThanOrEqual(4096);
    expect(fileName('Fluxo de Autenticação!')).toBe('fluxo-de-autenticacao.png');
    expect(fileName('  ')).toBe('quadro.png');
  });
});
