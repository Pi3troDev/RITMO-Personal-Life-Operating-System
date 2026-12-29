import { z } from 'zod';
import { dateSchema } from './common';

export const insightKindSchema = z.enum([
  'weekday_tasks',
  'habit_trend',
  'sleep_mood',
  'area_time',
  'category_spending',
  'study_rhythm',
  'reading_rhythm',
]);
export type InsightKind = z.infer<typeof insightKindSchema>;

/**
 * Um padrão nunca aparece sem amostra mínima e sempre diz de quantos registros saiu. As frases
 * vêm prontas do servidor: são coincidências observadas, não causas nem conselhos.
 */
export const insightPatternSchema = z.object({
  kind: insightKindSchema,
  title: z.string(),
  statement: z.string(),
  details: z.array(z.string()),
  sample: z.string(),
  /** Vazio quando um gráfico não ajuda. */
  chart: z.array(
    z.object({ label: z.string(), value: z.number().int().nonnegative(), display: z.string() }),
  ),
  /** Rota do app onde esses registros são feitos. */
  link: z.string().startsWith('/'),
});
export type InsightPattern = z.infer<typeof insightPatternSchema>;

/** Um padrão que ainda espera registros. */
export const insightPendingSchema = z.object({
  kind: insightKindSchema,
  title: z.string(),
  hint: z.string(),
  have: z.number().int().nonnegative(),
  need: z.number().int().positive(),
  link: z.string().startsWith('/'),
});
export type InsightPending = z.infer<typeof insightPendingSchema>;

export const insightsSchema = z.object({
  generatedOn: dateSchema,
  patterns: z.array(insightPatternSchema),
  pending: z.array(insightPendingSchema),
});
export type Insights = z.infer<typeof insightsSchema>;
