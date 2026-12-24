import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

/**
 * Espiritualidade: leitura da Bíblia, oração, jejum, devocional, versículos e gratidão.
 * Contrato de `/api/v1/spiritual`. Os limites são os mesmos da API.
 *
 * Nenhum texto bíblico vem com o sistema (direitos autorais das traduções): os versículos guardados
 * são digitados pela própria pessoa.
 */
export const SPIRITUAL_LIMITS = {
  prayerTitle: 200,
  prayerText: 4000,
  note: 2000,
  fastType: 60,
  purpose: 500,
  passage: 200,
  devotionalText: 4000,
  reference: 120,
  verseText: 2000,
  journalText: 2000,
  /** Por conta. */
  requests: 1000,
  prayerLogs: 5000,
  fasts: 1000,
  verses: 1000,
  journalEntries: 5000,
} as const;

export const testamentSchema = z.enum(['old', 'new']);
export type Testament = z.infer<typeof testamentSchema>;

/** Código (USFM), nome e número de capítulos, na ordem da Bíblia de 66 livros. */
const OLD_TESTAMENT = [
  ['GEN', 'Gênesis', 50],
  ['EXO', 'Êxodo', 40],
  ['LEV', 'Levítico', 27],
  ['NUM', 'Números', 36],
  ['DEU', 'Deuteronômio', 34],
  ['JOS', 'Josué', 24],
  ['JDG', 'Juízes', 21],
  ['RUT', 'Rute', 4],
  ['1SA', '1 Samuel', 31],
  ['2SA', '2 Samuel', 24],
  ['1KI', '1 Reis', 22],
  ['2KI', '2 Reis', 25],
  ['1CH', '1 Crônicas', 29],
  ['2CH', '2 Crônicas', 36],
  ['EZR', 'Esdras', 10],
  ['NEH', 'Neemias', 13],
  ['EST', 'Ester', 10],
  ['JOB', 'Jó', 42],
  ['PSA', 'Salmos', 150],
  ['PRO', 'Provérbios', 31],
  ['ECC', 'Eclesiastes', 12],
  ['SNG', 'Cânticos', 8],
  ['ISA', 'Isaías', 66],
  ['JER', 'Jeremias', 52],
  ['LAM', 'Lamentações', 5],
  ['EZK', 'Ezequiel', 48],
  ['DAN', 'Daniel', 12],
  ['HOS', 'Oseias', 14],
  ['JOL', 'Joel', 3],
  ['AMO', 'Amós', 9],
  ['OBA', 'Obadias', 1],
  ['JON', 'Jonas', 4],
  ['MIC', 'Miqueias', 7],
  ['NAM', 'Naum', 3],
  ['HAB', 'Habacuque', 3],
  ['ZEP', 'Sofonias', 3],
  ['HAG', 'Ageu', 2],
  ['ZEC', 'Zacarias', 14],
  ['MAL', 'Malaquias', 4],
] as const;

const NEW_TESTAMENT = [
  ['MAT', 'Mateus', 28],
  ['MRK', 'Marcos', 16],
  ['LUK', 'Lucas', 24],
  ['JHN', 'João', 21],
  ['ACT', 'Atos', 28],
  ['ROM', 'Romanos', 16],
  ['1CO', '1 Coríntios', 16],
  ['2CO', '2 Coríntios', 13],
  ['GAL', 'Gálatas', 6],
  ['EPH', 'Efésios', 6],
  ['PHP', 'Filipenses', 4],
  ['COL', 'Colossenses', 4],
  ['1TH', '1 Tessalonicenses', 5],
  ['2TH', '2 Tessalonicenses', 3],
  ['1TI', '1 Timóteo', 6],
  ['2TI', '2 Timóteo', 4],
  ['TIT', 'Tito', 3],
  ['PHM', 'Filemom', 1],
  ['HEB', 'Hebreus', 13],
  ['JAS', 'Tiago', 5],
  ['1PE', '1 Pedro', 5],
  ['2PE', '2 Pedro', 3],
  ['1JN', '1 João', 5],
  ['2JN', '2 João', 1],
  ['3JN', '3 João', 1],
  ['JUD', 'Judas', 1],
  ['REV', 'Apocalipse', 22],
] as const;

export interface BibleBook {
  code: string;
  name: string;
  chapters: number;
  testament: Testament;
}

export const BIBLE_BOOKS: readonly BibleBook[] = [
  ...OLD_TESTAMENT.map(([code, name, chapters]) => ({
    code,
    name,
    chapters,
    testament: 'old' as const,
  })),
  ...NEW_TESTAMENT.map(([code, name, chapters]) => ({
    code,
    name,
    chapters,
    testament: 'new' as const,
  })),
];

// ---- Bíblia ------------------------------------------------------------------------------------

export const biblePlanScopeSchema = z.enum(['bible', 'old_testament', 'new_testament']);
export type BiblePlanScope = z.infer<typeof biblePlanScopeSchema>;

export const biblePlanSchema = z.object({
  scope: biblePlanScopeSchema,
  targetDate: dateSchema,
  totalChapters: z.number().int().positive(),
  readChapters: z.number().int().nonnegative(),
  /** Dias até a data, contando hoje; 0 quando ela já passou. */
  daysLeft: z.number().int().nonnegative(),
  /** Quanto ler por dia para terminar na data; nulo se já terminou ou a data passou. */
  chaptersPerDay: z.number().int().positive().nullable(),
});
export type BiblePlan = z.infer<typeof biblePlanSchema>;

export const bibleProgressSchema = z.object({
  /** Só os livros com algum capítulo lido. */
  books: z.array(z.object({ book: z.string(), chapters: z.array(z.number().int().positive()) })),
  chaptersToday: z.number().int().nonnegative(),
  plan: biblePlanSchema.nullable(),
});
export type BibleProgress = z.infer<typeof bibleProgressSchema>;

export const biblePlanInputSchema = z.object({
  scope: biblePlanScopeSchema,
  targetDate: z.iso.date('Escolha a data.'),
});
export type BiblePlanInput = z.infer<typeof biblePlanInputSchema>;

// ---- Oração ------------------------------------------------------------------------------------

export const prayerStatusSchema = z.enum(['active', 'answered', 'archived']);
export type PrayerStatus = z.infer<typeof prayerStatusSchema>;

export const prayerRequestSchema = z.object({
  id: idSchema,
  title: z.string(),
  details: z.string(),
  status: prayerStatusSchema,
  testimony: z.string(),
  answeredOn: dateSchema.nullable(),
  createdAt: dateTimeSchema,
});
export type PrayerRequest = z.infer<typeof prayerRequestSchema>;

/** O pedido inteiro: serve para criar (sempre ativo) e para editar. */
export const prayerRequestInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Escreva o pedido.')
    .max(SPIRITUAL_LIMITS.prayerTitle, 'Use até 200 caracteres.'),
  details: z.string().max(SPIRITUAL_LIMITS.prayerText, 'Use até 4000 caracteres.').default(''),
  status: prayerStatusSchema.optional(),
  testimony: z.string().max(SPIRITUAL_LIMITS.prayerText, 'Use até 4000 caracteres.').default(''),
});
export type PrayerRequestInput = z.infer<typeof prayerRequestInputSchema>;

export const prayerLogSchema = z.object({
  id: idSchema,
  date: dateSchema,
  minutes: z.number().int().positive().nullable(),
  note: z.string(),
  requestId: idSchema.nullable(),
});
export type PrayerLog = z.infer<typeof prayerLogSchema>;

export const prayerLogInputSchema = z.object({
  /** Sem data, o servidor usa hoje. */
  date: dateSchema.optional(),
  minutes: z
    .number()
    .int('Use minutos inteiros.')
    .min(1, 'Os minutos começam em 1.')
    .max(24 * 60, 'Um dia tem no máximo 1440 minutos.')
    .nullable()
    .optional(),
  note: z.string().max(SPIRITUAL_LIMITS.note, 'Use até 2000 caracteres.').default(''),
  requestId: idSchema.nullable().optional(),
});
export type PrayerLogInput = z.infer<typeof prayerLogInputSchema>;

// ---- Jejum -------------------------------------------------------------------------------------
// Só registro: o sistema não sugere duração nem acompanha meta.

export const fastSchema = z.object({
  id: idSchema,
  type: z.string(),
  startedAt: dateTimeSchema,
  /** Nulo enquanto o jejum está em andamento. */
  endedAt: dateTimeSchema.nullable(),
  purpose: z.string(),
  notes: z.string(),
});
export type Fast = z.infer<typeof fastSchema>;

export const fastInputSchema = z
  .object({
    type: z
      .string()
      .trim()
      .min(1, 'Diga o tipo do jejum.')
      .max(SPIRITUAL_LIMITS.fastType, 'Use até 60 caracteres.'),
    /** Sem início, o servidor usa agora. */
    startedAt: dateTimeSchema.optional(),
    endedAt: dateTimeSchema.nullable().optional(),
    purpose: z.string().max(SPIRITUAL_LIMITS.purpose, 'Use até 500 caracteres.').default(''),
    notes: z.string().max(SPIRITUAL_LIMITS.note, 'Use até 2000 caracteres.').default(''),
  })
  .refine(
    (v) => !v.startedAt || !v.endedAt || Date.parse(v.endedAt) >= Date.parse(v.startedAt),
    { message: 'O fim precisa ser depois do início.', path: ['endedAt'] },
  );
export type FastInput = z.infer<typeof fastInputSchema>;

// ---- Palavra -----------------------------------------------------------------------------------

export const devotionalSchema = z.object({
  id: idSchema,
  date: dateSchema,
  passage: z.string(),
  /** O que Deus falou. */
  message: z.string(),
  application: z.string(),
});
export type Devotional = z.infer<typeof devotionalSchema>;

export const devotionalInputSchema = z
  .object({
    passage: z
      .string()
      .trim()
      .max(SPIRITUAL_LIMITS.passage, 'Use até 200 caracteres na passagem.')
      .default(''),
    message: z
      .string()
      .max(SPIRITUAL_LIMITS.devotionalText, 'Use até 4000 caracteres.')
      .default(''),
    application: z
      .string()
      .max(SPIRITUAL_LIMITS.devotionalText, 'Use até 4000 caracteres.')
      .default(''),
  })
  .refine((v) => [v.passage, v.message, v.application].some((text) => text.trim() !== ''), {
    message: 'Escreva ao menos um dos campos.',
    path: ['message'],
  });
export type DevotionalInput = z.infer<typeof devotionalInputSchema>;

export const savedVerseSchema = z.object({
  id: idSchema,
  reference: z.string(),
  text: z.string(),
  note: z.string(),
  createdAt: dateTimeSchema,
});
export type SavedVerse = z.infer<typeof savedVerseSchema>;

export const savedVerseInputSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(1, 'Informe a referência (ex.: João 3:16).')
    .max(SPIRITUAL_LIMITS.reference, 'Use até 120 caracteres na referência.'),
  text: z
    .string()
    .trim()
    .min(1, 'Digite o versículo.')
    .max(SPIRITUAL_LIMITS.verseText, 'Use até 2000 caracteres.'),
  note: z.string().max(SPIRITUAL_LIMITS.note, 'Use até 2000 caracteres.').default(''),
});
export type SavedVerseInput = z.infer<typeof savedVerseInputSchema>;

// ---- Gratidão ----------------------------------------------------------------------------------

export const journalEntrySchema = z.object({
  id: idSchema,
  date: dateSchema,
  text: z.string(),
});
export type JournalEntry = z.infer<typeof journalEntrySchema>;

export const journalEntryInputSchema = z.object({
  date: dateSchema.optional(),
  text: z
    .string()
    .trim()
    .min(1, 'Escreva algo.')
    .max(SPIRITUAL_LIMITS.journalText, 'Use até 2000 caracteres.'),
});
export type JournalEntryInput = z.infer<typeof journalEntryInputSchema>;
