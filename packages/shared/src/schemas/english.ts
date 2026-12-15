/**
 * Centro de Inglês: prática, diário de escrita, registro de aulas, configurações e resumo.
 * Contrato de `/api/v1/english`; o PUT substitui todos os campos editáveis. Os cartões de
 * vocabulário ficam em `english-cards.ts`.
 */
import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

export const ENGLISH_LIMITS = {
  practicePerDay: 60,
  entries: 400,
  classes: 500,
  keywords: 10,
} as const;

// ---- Habilidades e níveis ---------------------------------------------------------------------

export const ENGLISH_SKILLS = ['listening', 'reading', 'speaking', 'writing'] as const;
export const englishSkillSchema = z.enum(ENGLISH_SKILLS);
export type EnglishSkill = z.infer<typeof englishSkillSchema>;

export const ENGLISH_SKILL_LABELS: Record<EnglishSkill, string> = {
  listening: 'Escuta',
  reading: 'Leitura',
  speaking: 'Fala',
  writing: 'Escrita',
};

export const ENGLISH_LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'] as const;
export const englishLevelSchema = z.enum(ENGLISH_LEVELS);
export type EnglishLevel = z.infer<typeof englishLevelSchema>;

export const ENGLISH_LEVEL_LABELS: Record<EnglishLevel, string> = {
  a1: 'A1',
  a2: 'A2',
  b1: 'B1',
  b2: 'B2',
  c1: 'C1',
  c2: 'C2',
};

// ---- Prática ----------------------------------------------------------------------------------

export const englishPracticeSchema = z.object({
  id: idSchema,
  date: dateSchema,
  skill: englishSkillSchema,
  minutes: z.number().int().positive(),
  note: z.string(),
  createdAt: dateTimeSchema,
});
export type EnglishPractice = z.infer<typeof englishPracticeSchema>;

export const englishPracticeInputSchema = z.object({
  date: dateSchema,
  skill: englishSkillSchema,
  minutes: z
    .number('Informe os minutos')
    .int('Use minutos inteiros')
    .min(1, 'Informe pelo menos 1 minuto')
    .max(600, 'Use no máximo 600 minutos'),
  note: z.string().max(300, 'A nota passa de 300 caracteres').default(''),
});
export type EnglishPracticeInput = z.input<typeof englishPracticeInputSchema>;

// ---- Diário de escrita ------------------------------------------------------------------------

export const englishEntrySchema = z.object({
  id: idSchema,
  date: dateSchema,
  /** O assunto do dia (pergunta em inglês) a que o texto responde. */
  prompt: z.string(),
  text: z.string(),
  /** Calculado pelo servidor: palavras separadas por espaço. */
  wordCount: z.number().int().nonnegative(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
export type EnglishEntry = z.infer<typeof englishEntrySchema>;

export const englishEntryInputSchema = z.object({
  date: dateSchema,
  prompt: z.string().max(200).default(''),
  /** Sem `trim`: quebras de linha e espaços do começo fazem parte do texto. */
  text: z
    .string()
    .refine((value) => value.trim().length > 0, 'Escreva alguma coisa antes de salvar')
    .refine((value) => value.length <= 4000, 'O texto passa de 4000 caracteres'),
});
export type EnglishEntryInput = z.input<typeof englishEntryInputSchema>;

// ---- Registro de aulas ------------------------------------------------------------------------

export const englishClassSchema = z.object({
  id: idSchema,
  date: dateSchema,
  title: z.string(),
  minutes: z.number().int().positive(),
  /** `refId` do item da agenda: evita registrar duas vezes a mesma aula. */
  eventRef: z.string().nullable(),
  learned: z.string(),
  mistakes: z.string(),
  nextSteps: z.string(),
  rating: z.number().int().min(1).max(5).nullable(),
  createdAt: dateTimeSchema,
});
export type EnglishClass = z.infer<typeof englishClassSchema>;

export const englishClassInputSchema = z.object({
  date: dateSchema,
  title: z
    .string()
    .trim()
    .min(1, 'Dê um título à aula')
    .max(160, 'Use até 160 caracteres no título'),
  minutes: z
    .number('Informe os minutos')
    .int('Use minutos inteiros')
    .min(1, 'Informe pelo menos 1 minuto')
    .max(300, 'Use no máximo 300 minutos'),
  eventRef: z.string().max(120).nullish(),
  learned: z.string().max(2000, 'O que aprendi passa de 2000 caracteres').default(''),
  mistakes: z.string().max(2000, 'Os erros passam de 2000 caracteres').default(''),
  nextSteps: z.string().max(1000, 'Os próximos passos passam de 1000 caracteres').default(''),
  rating: z.number().int().min(1).max(5).nullish(),
});
export type EnglishClassInput = z.input<typeof englishClassInputSchema>;

// ---- Configurações ----------------------------------------------------------------------------

export const englishSettingsSchema = z.object({
  /** Palavras que identificam uma aula de inglês no título do evento do Google. */
  classKeywords: z.array(z.string()),
  weeklyGoalMinutes: z.number().int().nonnegative().nullable(),
  level: englishLevelSchema,
  targetLevel: englishLevelSchema,
  targetDate: dateSchema.nullable(),
});
export type EnglishSettings = z.infer<typeof englishSettingsSchema>;

export const englishSettingsInputSchema = z.object({
  classKeywords: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'Cada palavra precisa ter ao menos 1 caractere')
        .max(40, 'Cada palavra pode ter até 40 caracteres'),
    )
    .max(ENGLISH_LIMITS.keywords, `Use até ${ENGLISH_LIMITS.keywords} palavras`),
  weeklyGoalMinutes: z
    .number()
    .int('Use minutos inteiros')
    .min(0, 'A meta não pode ser negativa')
    .max(3000, 'A meta passa de 3000 minutos por semana')
    .nullable(),
  level: englishLevelSchema,
  targetLevel: englishLevelSchema,
  targetDate: dateSchema.nullable(),
});
export type EnglishSettingsInput = z.infer<typeof englishSettingsInputSchema>;

/** O que o servidor devolve a quem nunca salvou configurações. */
export const DEFAULT_ENGLISH_SETTINGS: EnglishSettings = {
  classKeywords: ['inglês', 'ingles', 'english', 'conversação', 'conversation'],
  weeklyGoalMinutes: 150,
  level: 'a2',
  targetLevel: 'b2',
  targetDate: null,
};

// ---- Resumo -----------------------------------------------------------------------------------

export const englishSummarySchema = z.object({
  date: dateSchema,
  today: z.object({
    reviews: z.number().int().nonnegative(),
    minutes: z.number().int().nonnegative(),
  }),
  week: z.object({
    /** A segunda-feira da semana. */
    start: dateSchema,
    minutesBySkill: z.object({
      listening: z.number().int().nonnegative(),
      reading: z.number().int().nonnegative(),
      speaking: z.number().int().nonnegative(),
      writing: z.number().int().nonnegative(),
    }),
    totalMinutes: z.number().int().nonnegative(),
    goalMinutes: z.number().int().nonnegative().nullable(),
    /** Parte dos minutos que veio das aulas registradas. */
    classMinutes: z.number().int().nonnegative(),
  }),
  /** Dias seguidos com revisão ou prática; hoje sem nada ainda não quebra a sequência. */
  streak: z.number().int().nonnegative(),
  cards: z.object({
    total: z.number().int().nonnegative(),
    new: z.number().int().nonnegative(),
    learning: z.number().int().nonnegative(),
    mastered: z.number().int().nonnegative(),
    dueToday: z.number().int().nonnegative(),
  }),
  /** Os últimos 84 dias, do mais antigo para o mais novo. */
  days: z.array(
    z.object({
      date: dateSchema,
      minutes: z.number().int().nonnegative(),
      reviews: z.number().int().nonnegative(),
    }),
  ),
});
export type EnglishSummary = z.infer<typeof englishSummarySchema>;
export type EnglishSummaryDay = EnglishSummary['days'][number];
