import { devBoardDocumentSchema, type DevBoardDocument } from '@ritmo/shared';
import { describe, expect, it } from 'vitest';
import {
  connectChain,
  copyItems,
  createNode,
  documentBounds,
  freeSpot,
  NODE_KINDS,
  normalizeDocument,
  removeItems,
} from './convert';
import { BOARD_TEMPLATES } from './templates';

const empty: DevBoardDocument = { nodes: [], edges: [] };

function pair(): DevBoardDocument {
  const a = createNode('box', { x: 0, y: 0 });
  const b = createNode('database', { x: 300, y: 0 });
  return connectChain({ nodes: [a, b], edges: [] }, [a.id, b.id]);
}

type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('espaço livre para um elemento novo', () => {
  it('fica no meio da vista quando está livre', () => {
    const node = createNode('box', { x: 400, y: 300 });
    expect(freeSpot([], node)).toEqual({ x: 320, y: 260 });
  });

  it('desvia para o lado livre mais próximo, sem encostar', () => {
    const under = createNode('box', { x: 0, y: 0 });
    const node = createNode('box', { x: 0, y: 0 });
    const spot = freeSpot([under], node);
    expect(overlaps({ ...node, ...spot }, under)).toBe(false);
    // Caixa de 160×72: acima ou abaixo é mais perto que ao lado.
    expect(spot.x).toBe(node.x);
    expect(Math.abs(spot.y - node.y)).toBeLessThan(110);
  });

  it('nunca cobre ninguém, mesmo com o mesmo ponto pedido muitas vezes', () => {
    for (const template of BOARD_TEMPLATES) {
      const nodes = [...template.create().nodes];
      const fixed = nodes.length;
      for (const type of Object.keys(NODE_KINDS) as (keyof typeof NODE_KINDS)[]) {
        for (let i = 0; i < 3; i++) {
          const node = createNode(type, { x: 563, y: 147 });
          nodes.push({ ...node, ...freeSpot(nodes, node) });
        }
      }
      nodes.slice(fixed).forEach((node, i) => {
        for (const other of nodes.slice(0, fixed + i)) {
          expect(overlaps(node, other), `${template.id}: ${node.type} sobre ${other.type}`).toBe(false);
        }
      });
    }
  });
});

describe('documento do quadro', () => {
  it('todos os modelos passam pela validação da API', () => {
    for (const template of BOARD_TEMPLATES) {
      const document = template.create();
      expect(devBoardDocumentSchema.safeParse(document).error, template.id).toBeUndefined();
      expect(normalizeDocument(document)).toEqual(document);
    }
  });

  it('ajusta posições e tamanhos aos limites e descarta setas soltas', () => {
    const node = { ...createNode('box', { x: 0, y: 0 }), x: 1e9, y: -10.6, width: 2, height: 9999 };
    const document = normalizeDocument({
      nodes: [node],
      edges: [{ id: 'e1', source: node.id, target: 'sumiu', label: '', dashed: false }],
    });
    expect(document.nodes[0]).toMatchObject({ x: 100000, y: -11, width: 10, height: 4000 });
    expect(document.edges).toHaveLength(0);
  });

  it('a validação recusa campos a mais, ids repetidos e setas para fora', () => {
    const node = createNode('note', { x: 0, y: 0 });
    const bad = [
      { nodes: [{ ...node, html: '<b>' }], edges: [] },
      { nodes: [node, node], edges: [] },
      { nodes: [node], edges: [{ id: 'e', source: node.id, target: 'x', label: null, dashed: false }] },
    ];
    for (const document of bad) expect(devBoardDocumentSchema.safeParse(document).success).toBe(false);
  });

  it('copia os escolhidos e as setas entre eles, com novos identificadores', () => {
    const source = pair();
    const { document, nodeIds } = copyItems(source, source, new Set(source.nodes.map((n) => n.id)));
    expect(document.nodes).toHaveLength(4);
    expect(document.edges).toHaveLength(2);
    expect(new Set(document.nodes.map((n) => n.id)).size).toBe(4);
    expect(document.edges[1]).toMatchObject({ source: nodeIds[0], target: nodeIds[1] });
    expect(document.nodes[2]!.x).toBe(source.nodes[0]!.x + 24);
  });

  it('não repete seta, não liga o elemento nele mesmo e apaga as setas presas', () => {
    const document = pair();
    const [a, b] = document.nodes.map((n) => n.id) as [string, string];
    expect(connectChain(document, [a, b])).toBe(document);
    expect(connectChain(document, [a, a])).toBe(document);
    expect(removeItems(document, new Set([a]), new Set()).edges).toHaveLength(0);
    expect(removeItems(document, new Set(), new Set([document.edges[0]!.id])).nodes).toHaveLength(2);
  });

  it('calcula o retângulo que envolve o desenho', () => {
    expect(documentBounds(empty.nodes)).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    const { nodes } = pair();
    expect(documentBounds(nodes)).toEqual({ x: -80, y: -55, width: 445, height: 110 });
  });
});
