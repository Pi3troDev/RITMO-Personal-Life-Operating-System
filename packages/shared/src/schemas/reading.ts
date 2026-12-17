import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

/** Leitura: a estante, o avanço por dia e as citações. Os limites são os mesmos da API. */
export const READING_LIMITS = {
  title: 200,
  author: 120,
  category: 40,
  link: 500,
  notes: 4000,
  pages: 20000,
  quote: 2000,
  comment: 2000,
  /** Quantos livros cabem na estante. */
  books: 300,
  /** Tamanho máximo da capa enviada (8 MB). */
  coverBytes: 8 * 1024 * 1024,
} as const;

/** A API confere o conteúdo do arquivo; estes são os únicos formatos aceitos. */
export const BOOK_COVER_TYPES = ['image/jpeg', 'image/png'] as const;

export const bookStatusSchema = z.enum(['want_to_read', 'reading', 'paused', 'finished']);
export type BookStatus = z.infer<typeof bookStatusSchema>;

export const bookSchema = z.object({
  id: idSchema,
  title: z.string(),
  author: z.string(),
  category: z.string(),
  totalPages: z.number().int().positive(),
  currentPage: z.number().int().nonnegative(),
  /** 0 a 100, calculado pelo servidor. */
  progress: z.number().int().min(0).max(100),
  status: bookStatusSchema,
  link: z.string().nullable(),
  notes: z.string(),
  rating: z.number().int().min(1).max(5).nullable(),
  startedOn: dateSchema.nullable(),
  finishedOn: dateSchema.nullable(),
  /** Ritmo recente em páginas por dia; nulo se não está sendo lido ou não houve leitura. */
  pagesPerDay: z.number().int().positive().nullable(),
  estimatedFinish: dateSchema.nullable(),
  hasCover: z.boolean(),
  /** Muda a cada troca de capa; é usada só como chave de cache. */
  coverVersion: z.union([z.string(), z.number()]).nullable(),
  createdAt: dateTimeSchema,
});
export type Book = z.infer<typeof bookSchema>;

const pageSchema = z
  .number({ error: 'Informe um número de página.' })
  .int('A página é um número inteiro.')
  .max(READING_LIMITS.pages, 'O limite é de 20.000 páginas.');

/** O livro inteiro: serve para criar e para editar. `currentPage` só vale na criação. */
export const bookInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Informe o nome do livro.')
    .max(READING_LIMITS.title, 'Use até 200 caracteres no nome.'),
  author: z.string().trim().max(READING_LIMITS.author, 'Use até 120 caracteres.').default(''),
  category: z.string().trim().max(READING_LIMITS.category, 'Use até 40 caracteres.').default(''),
  totalPages: pageSchema.min(1, 'Quantas páginas o livro tem?'),
  currentPage: pageSchema.min(0, 'A página não pode ser negativa.').optional(),
  status: bookStatusSchema.optional(),
  link: z
    .string()
    .trim()
    .max(READING_LIMITS.link, 'O link passa de 500 caracteres.')
    .regex(/^https?:\/\/[^\s/?#@]+([/?#]\S*)?$/i, 'O link deve começar com http:// ou https://')
    .nullable()
    .optional(),
  notes: z.string().max(READING_LIMITS.notes, 'Use até 4000 caracteres.').default(''),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  finishedOn: dateSchema.nullable().optional(),
});
export type BookInput = z.infer<typeof bookInputSchema>;

export const bookProgressInputSchema = z.object({
  page: pageSchema.min(0, 'A página não pode ser negativa.'),
});

export const readingLogSchema = z.object({
  id: idSchema,
  date: dateSchema,
  startPage: z.number().int().nonnegative(),
  endPage: z.number().int().nonnegative(),
  pages: z.number().int().positive(),
});
export type ReadingLog = z.infer<typeof readingLogSchema>;

export const bookQuoteSchema = z.object({
  id: idSchema,
  text: z.string(),
  page: z.number().int().positive().nullable(),
  comment: z.string(),
  createdAt: dateTimeSchema,
});
export type BookQuote = z.infer<typeof bookQuoteSchema>;

export const bookQuoteInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Escreva a citação.')
    .max(READING_LIMITS.quote, 'Use até 2000 caracteres.'),
  page: pageSchema.min(1, 'A página começa em 1.').nullable().optional(),
  comment: z.string().trim().max(READING_LIMITS.comment, 'Use até 2000 caracteres.').default(''),
});
export type BookQuoteInput = z.infer<typeof bookQuoteInputSchema>;

export const readingSummarySchema = z.object({
  pagesToday: z.number().int().nonnegative(),
  pagesLast7: z.number().int().nonnegative(),
  streakDays: z.number().int().nonnegative(),
  finishedThisYear: z.number().int().nonnegative(),
  /** Os últimos 14 dias, do mais antigo para hoje. */
  days: z.array(z.object({ date: dateSchema, pages: z.number().int().nonnegative() })),
});
export type ReadingSummary = z.infer<typeof readingSummarySchema>;
