import { z } from 'zod';
import { dateSchema, idSchema, timeSchema } from './common';

/**
 * Saúde: plano de treino, treinos e caminhadas, água, sono e refeições. Contrato de `/api/v1/health`;
 * os limites são os mesmos da API. São registros pessoais: não há nota nem recomendação.
 */
export const HEALTH_LIMITS = {
  title: 80,
  planDetails: 2000,
  notes: 2000,
  meal: 500,
  durationMinutes: 24 * 60,
  distanceMeters: 1_000_000,
  /** Quanto dá para somar (ou tirar) de água em um toque. */
  waterStepMl: 5000,
  waterGoalMinMl: 100,
  waterDayMl: 10_000,
  weeklyWorkouts: 21,
  workoutsPerDay: 10,
  mealsPerDay: 20,
  historyDays: 90,
  /** Até quantos dias atrás dá para registrar. */
  pastDays: 365,
} as const;

export const workoutTypeSchema = z.enum(['strength', 'walk', 'cardio', 'other']);
export type WorkoutType = z.infer<typeof workoutTypeSchema>;

export const mealKindSchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack']);
export type MealKind = z.infer<typeof mealKindSchema>;

/** Esforço sentido e qualidade do sono: de 1 a 5. */
const scaleSchema = z.number().int().min(1).max(5);

// ---- Plano e treinos --------------------------------------------------------------------------

export const planDaySchema = z.object({
  /** 1 = segunda … 7 = domingo. */
  weekday: z.number().int().min(1).max(7),
  title: z.string(),
  type: workoutTypeSchema,
  details: z.string(),
});
export type PlanDay = z.infer<typeof planDaySchema>;

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Dê um nome ao treino.')
  .max(HEALTH_LIMITS.title, 'Use até 80 caracteres no nome.');

export const planDayInputSchema = z.object({
  title: titleSchema,
  type: workoutTypeSchema,
  details: z.string().max(HEALTH_LIMITS.planDetails, 'Use até 2000 caracteres.').default(''),
});
export type PlanDayInput = z.infer<typeof planDayInputSchema>;

export const workoutSchema = z.object({
  id: idSchema,
  date: dateSchema,
  type: workoutTypeSchema,
  title: z.string(),
  durationMinutes: z.number().int().positive(),
  distanceMeters: z.number().int().positive().nullable(),
  effort: scaleSchema.nullable(),
  notes: z.string(),
});
export type Workout = z.infer<typeof workoutSchema>;

export const workoutInputSchema = z.object({
  date: dateSchema.optional(),
  type: workoutTypeSchema,
  title: titleSchema,
  durationMinutes: z
    .number({ error: 'Informe a duração em minutos.' })
    .int('Use minutos inteiros.')
    .min(1, 'Informe pelo menos 1 minuto.')
    .max(HEALTH_LIMITS.durationMinutes, 'Um dia tem no máximo 1440 minutos.'),
  distanceMeters: z
    .number({ error: 'Informe a distância em quilômetros.' })
    .int()
    .min(1, 'A distância precisa ser maior que zero.')
    .max(HEALTH_LIMITS.distanceMeters, 'O limite é de 1000 km.')
    .nullable()
    .optional(),
  effort: scaleSchema.nullable().optional(),
  notes: z.string().max(HEALTH_LIMITS.notes, 'Use até 2000 caracteres.').default(''),
});
export type WorkoutInput = z.infer<typeof workoutInputSchema>;

// ---- Água, sono e refeições -------------------------------------------------------------------

export const waterInputSchema = z.object({
  /** Negativo desfaz um toque a mais. */
  amountMl: z.number().int().min(-HEALTH_LIMITS.waterStepMl).max(HEALTH_LIMITS.waterStepMl),
  date: dateSchema.optional(),
});
export type WaterInput = z.infer<typeof waterInputSchema>;

export const waterDaySchema = z.object({
  date: dateSchema,
  totalMl: z.number().int().nonnegative(),
});

export const sleepSchema = z.object({
  /** O dia em que a pessoa acordou. */
  date: dateSchema,
  bedTime: timeSchema,
  wakeTime: timeSchema,
  minutes: z.number().int().positive(),
  quality: scaleSchema.nullable(),
});
export type Sleep = z.infer<typeof sleepSchema>;

export const sleepInputSchema = z
  .object({
    bedTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe a hora em que dormiu.'),
    wakeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe a hora em que acordou.'),
    quality: scaleSchema.nullable().optional(),
  })
  .refine((v) => v.bedTime !== v.wakeTime, {
    message: 'A hora de dormir e a de acordar não podem ser iguais.',
    path: ['wakeTime'],
  });
export type SleepInput = z.infer<typeof sleepInputSchema>;

export const mealSchema = z.object({
  id: idSchema,
  date: dateSchema,
  kind: mealKindSchema,
  description: z.string(),
});
export type Meal = z.infer<typeof mealSchema>;

export const mealInputSchema = z.object({
  date: dateSchema.optional(),
  kind: mealKindSchema,
  description: z
    .string()
    .trim()
    .min(1, 'Escreva o que você comeu.')
    .max(HEALTH_LIMITS.meal, 'Use até 500 caracteres.'),
});
export type MealInput = z.infer<typeof mealInputSchema>;

// ---- Metas e visões ---------------------------------------------------------------------------

export const healthGoalsSchema = z.object({
  waterGoalMl: z.number().int().positive().nullable(),
  weeklyWorkouts: z.number().int().positive().nullable(),
});
export type HealthGoals = z.infer<typeof healthGoalsSchema>;

export const healthGoalsInputSchema = z.object({
  waterGoalMl: z
    .number()
    .int('Use um número inteiro de ml.')
    .min(HEALTH_LIMITS.waterGoalMinMl, 'A meta de água começa em 100 ml.')
    .max(HEALTH_LIMITS.waterDayMl, 'A meta de água vai até 10.000 ml.')
    .nullable(),
  weeklyWorkouts: z
    .number()
    .int('Use um número inteiro de treinos.')
    .min(1, 'A meta começa em 1 treino.')
    .max(HEALTH_LIMITS.weeklyWorkouts, 'A meta vai até 21 treinos por semana.')
    .nullable(),
});
export type HealthGoalsInput = z.infer<typeof healthGoalsInputSchema>;

export const weeklyActivitySchema = z.object({
  /** A segunda-feira. */
  start: dateSchema,
  sessions: z.number().int().nonnegative(),
  minutes: z.number().int().nonnegative(),
  distanceMeters: z.number().int().nonnegative(),
});
export type WeeklyActivity = z.infer<typeof weeklyActivitySchema>;

export const healthTodaySchema = z.object({
  date: dateSchema,
  plan: planDaySchema.nullable(),
  workouts: z.array(workoutSchema),
  waterMl: z.number().int().nonnegative(),
  sleep: sleepSchema.nullable(),
  meals: z.array(mealSchema),
  week: weeklyActivitySchema,
  goals: healthGoalsSchema,
});
export type HealthToday = z.infer<typeof healthTodaySchema>;

export const healthHistorySchema = z.object({
  /** Só os dias com registro, do mais novo para o mais antigo. */
  days: z.array(
    z.object({
      date: dateSchema,
      workouts: z.array(workoutSchema),
      waterMl: z.number().int().nonnegative(),
      sleep: sleepSchema.nullable(),
      meals: z.array(mealSchema),
    }),
  ),
  /** As últimas 8 semanas, da mais antiga para a atual. */
  weeks: z.array(weeklyActivitySchema),
  goals: healthGoalsSchema,
});
export type HealthHistory = z.infer<typeof healthHistorySchema>;
