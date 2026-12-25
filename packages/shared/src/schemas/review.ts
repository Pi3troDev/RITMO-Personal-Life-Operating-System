import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

export const REVIEW_LIMITS = { text: 4000, pageSize: 12 } as const;

export const reviewTypeSchema = z.enum(['weekly', 'monthly']);
export type ReviewType = z.infer<typeof reviewTypeSchema>;

const count = z.number().int().nonnegative();

/**
 * Os números de um período. Uma parte é nula quando não há nada registrado naquele módulo. São
 * contagens para informar: não há nota nem meta.
 */
export const reviewNumbersSchema = z.object({
  tasks: z.object({ completed: count, unfinished: count }).nullable(),
  habits: z.object({ done: count, expected: count, skipped: count }).nullable(),
  study: z.object({ minutes: count, sessions: count }).nullable(),
  reading: z.object({ pages: count, days: count, booksFinished: count }).nullable(),
  finance: z
    .object({
      incomeCents: count,
      expenseCents: count,
      /** O que foi para reserva e investimento, menos o que saiu de lá. */
      reservedCents: z.number().int(),
    })
    .nullable(),
  health: z
    .object({
      workouts: count,
      workoutMinutes: count,
      waterDays: count,
      averageWaterMl: count.nullable(),
      sleepNights: count,
      averageSleepMinutes: count.nullable(),
    })
    .nullable(),
  spiritual: z
    .object({ chapters: count, prayerDays: count, prayers: count, prayerMinutes: count })
    .nullable(),
  goals: z
    .object({
      moved: z.array(
        z.object({
          goalId: idSchema,
          name: z.string(),
          tasksDone: count,
          milestonesDone: count,
          habitDays: count,
          studyMinutes: count,
        }),
      ),
      /** Objetivos ativos sem nenhum registro no período. */
      idle: z.array(z.string()),
    })
    .nullable(),
  /** Dias em que cada humor foi anotado no Meu Dia. */
  moods: z.record(z.string(), count).nullable(),
});
export type ReviewNumbers = z.infer<typeof reviewNumbersSchema>;

export const reviewSchema = z.object({
  id: idSchema,
  type: reviewTypeSchema,
  periodStart: dateSchema,
  periodEnd: dateSchema,
  wentWell: z.string(),
  improve: z.string(),
  nextFocus: z.string(),
  /** Nulo enquanto é rascunho. */
  completedAt: dateTimeSchema.nullable(),
  updatedAt: dateTimeSchema,
});
export type Review = z.infer<typeof reviewSchema>;

export const reviewOverviewSchema = z.object({
  type: reviewTypeSchema,
  periodStart: dateSchema,
  periodEnd: dateSchema,
  /** Hoje no fuso do usuário. */
  today: dateSchema,
  /** Congelado se a revisão está concluída; calculado na hora caso contrário. */
  snapshot: z.object({
    current: reviewNumbersSchema,
    previous: reviewNumbersSchema,
    comparisonStart: dateSchema,
    comparisonEnd: dateSchema,
    comparedToDate: z.boolean(),
  }),
  review: reviewSchema.nullable(),
  /** O foco escrito na revisão do período anterior; vazio se não houver. */
  previousFocus: z.string(),
});
export type ReviewOverview = z.infer<typeof reviewOverviewSchema>;

export const reviewPageSchema = z.object({
  items: z.array(reviewSchema),
  page: count,
  size: count,
  totalItems: count,
  totalPages: count,
});
export type ReviewPage = z.infer<typeof reviewPageSchema>;

const reflectionText = z
  .string()
  .trim()
  .max(REVIEW_LIMITS.text, `Use no máximo ${REVIEW_LIMITS.text} caracteres.`)
  .default('');

export const saveReviewInputSchema = z.object({
  wentWell: reflectionText,
  improve: reflectionText,
  nextFocus: reflectionText,
  /** `true` conclui a revisão e congela os números. */
  complete: z.boolean().default(false),
});
export type SaveReviewInput = z.input<typeof saveReviewInputSchema>;
