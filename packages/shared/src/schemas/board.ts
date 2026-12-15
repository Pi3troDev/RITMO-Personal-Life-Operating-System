/** Quadros de fluxos e telas do Dev Space. Os limites são os mesmos da API (/api/v1/dev/boards). */
import { z } from 'zod';
import { dateTimeSchema, idSchema } from './common';
import { paletteColorSchema } from './day';

export const DEV_BOARD_LIMITS = {
  /** Quantos quadros cada pessoa pode ter. */
  count: 50,
  name: 120,
  nodes: 500,
  edges: 1000,
  nodeLabel: 500,
  edgeLabel: 200,
  position: 100_000,
  minSize: 10,
  maxSize: 4000,
  /** Tamanho do documento em JSON. */
  documentBytes: 500 * 1024,
} as const;

export const DEV_BOARD_NODE_TYPES = [
  'box',
  'diamond',
  'circle',
  'database',
  'queue',
  'cloud',
  'note',
  'text',
  'frame-phone',
  'frame-browser',
  'button',
  'input',
] as const;
export const devBoardNodeTypeSchema = z.enum(DEV_BOARD_NODE_TYPES);
export type DevBoardNodeType = z.infer<typeof devBoardNodeTypeSchema>;

const boardItemIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, 'Identificador inválido.');

const boardCoordinate = z.number().min(-DEV_BOARD_LIMITS.position).max(DEV_BOARD_LIMITS.position);
const boardSize = z.number().min(DEV_BOARD_LIMITS.minSize).max(DEV_BOARD_LIMITS.maxSize);

export const devBoardNodeSchema = z.strictObject({
  id: boardItemIdSchema,
  type: devBoardNodeTypeSchema,
  x: boardCoordinate,
  y: boardCoordinate,
  width: boardSize,
  height: boardSize,
  label: z.string().max(DEV_BOARD_LIMITS.nodeLabel),
  color: paletteColorSchema,
});
export type DevBoardNode = z.infer<typeof devBoardNodeSchema>;

export const devBoardEdgeSchema = z.strictObject({
  id: boardItemIdSchema,
  source: boardItemIdSchema,
  target: boardItemIdSchema,
  label: z.string().max(DEV_BOARD_LIMITS.edgeLabel).nullable(),
  dashed: z.boolean(),
});
export type DevBoardEdge = z.infer<typeof devBoardEdgeSchema>;

/** O desenho inteiro: ids únicos e setas sempre entre nós do próprio quadro. */
/** Tamanho em bytes (UTF-8), sem depender de APIs do navegador: este pacote não carrega os tipos do DOM. */
function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export const devBoardDocumentSchema = z
  .strictObject({
    nodes: z.array(devBoardNodeSchema).max(DEV_BOARD_LIMITS.nodes, 'O quadro aceita até 500 elementos.'),
    edges: z.array(devBoardEdgeSchema).max(DEV_BOARD_LIMITS.edges, 'O quadro aceita até 1000 setas.'),
  })
  .superRefine((document, context) => {
    const issue = (message: string) => context.addIssue({ code: 'custom', message });
    const nodeIds = new Set(document.nodes.map((node) => node.id));
    if (nodeIds.size !== document.nodes.length) issue('Há elementos com o mesmo identificador.');
    if (new Set(document.edges.map((edge) => edge.id)).size !== document.edges.length) {
      issue('Há setas com o mesmo identificador.');
    }
    if (document.edges.some((edge) => !nodeIds.has(edge.source) || !nodeIds.has(edge.target))) {
      issue('Há uma seta ligada a um elemento que não existe.');
    }
    if (utf8Length(JSON.stringify(document)) > DEV_BOARD_LIMITS.documentBytes) {
      issue('O quadro passou de 500 KB.');
    }
  });
export type DevBoardDocument = z.infer<typeof devBoardDocumentSchema>;

const boardNameSchema = z
  .string()
  .trim()
  .min(1, 'Dê um nome ao quadro.')
  .max(DEV_BOARD_LIMITS.name, 'Use até 120 caracteres no nome.');

/** O item da lista, sem o desenho. */
export const devBoardSummarySchema = z.object({
  id: idSchema,
  name: z.string(),
  version: z.number().int(),
  nodeCount: z.number().int().nonnegative(),
  updatedAt: dateTimeSchema,
  createdAt: dateTimeSchema,
});
export type DevBoardSummary = z.infer<typeof devBoardSummarySchema>;

/**
 * O quadro aberto. A leitura não repete os limites do desenho: um dado antigo fora deles ainda
 * deve abrir (o editor o ajusta antes de salvar).
 */
export const devBoardSchema = devBoardSummarySchema.extend({
  document: z.object({
    nodes: z.array(
      z.object({
        id: z.string(),
        type: devBoardNodeTypeSchema,
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
        label: z.string(),
        color: paletteColorSchema,
      }),
    ),
    edges: z.array(
      z.object({
        id: z.string(),
        source: z.string(),
        target: z.string(),
        label: z.string().nullable(),
        dashed: z.boolean(),
      }),
    ),
  }),
});
export type DevBoard = z.infer<typeof devBoardSchema>;

export const devBoardCreateInputSchema = z.strictObject({
  name: boardNameSchema,
  document: devBoardDocumentSchema.optional(),
});
export type DevBoardCreateInput = z.infer<typeof devBoardCreateInputSchema>;

/** O PUT substitui nome e desenho; `version` evita que uma aba apague o que outra salvou. */
export const devBoardUpdateInputSchema = z.strictObject({
  name: boardNameSchema,
  document: devBoardDocumentSchema,
  version: z.number().int(),
});
export type DevBoardUpdateInput = z.infer<typeof devBoardUpdateInputSchema>;
