import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema, timeSchema } from './common';
import { paletteColorSchema } from './day';

export const habitTargetTypeSchema = z.enum(['check', 'duration', 'quantity']);
export type HabitTargetType = z.infer<typeof habitTargetTypeSchema>;

export const habitStatusSchema = z.enum(['active', 'paused', 'archived']);
export type HabitStatus = z.infer<typeof habitStatusSchema>;

/**
 * `done`    — the habit was performed.
 * `partial` — some of the duration or quantity was done, less than the target.
 * `skipped` — an exceptional day (travel, illness…). It neither counts as done nor breaks a streak.
 * A scheduled day without a check-in is simply "not registered"; it is never stored as a failure.
 */
export const habitCheckinStatusSchema = z.enum(['done', 'partial', 'skipped']);
export type HabitCheckinStatus = z.infer<typeof habitCheckinStatusSchema>;

export const habitCheckinSchema = z.object({
  habitId: idSchema,
  date: dateSchema,
  status: habitCheckinStatusSchema,
  /** Minutes or quantity, according to the habit's target type. */
  value: z.number().nonnegative().nullable(),
});
export type HabitCheckin = z.infer<typeof habitCheckinSchema>;

export const habitSchema = z.object({
  id: idSchema,
  name: z.string(),
  /** Name of the icon drawn by the screen. */
  icon: z.string(),
  color: paletteColorSchema,
  areaId: idSchema.nullable(),
  goalId: idSchema.nullable(),
  /** Days of the week the habit is scheduled for: 0 = Sunday … 6 = Saturday. */
  weekdays: z.array(z.number().int().min(0).max(6)),
  suggestedTime: timeSchema.nullable(),
  targetType: habitTargetTypeSchema,
  targetValue: z.number().positive().nullable(),
  targetUnit: z.string().nullable(),
  notes: z.string().nullable(),
  status: habitStatusSchema,
  createdAt: dateTimeSchema,
  /** Which weekdays were expected from each date on, oldest first; empty means paused. */
  schedule: z.array(z.object({ from: dateSchema, weekdays: z.array(z.number().int()) })),
  /** Computed by the server. */
  stats: z.object({
    currentStreak: z.number().int().nonnegative(),
    bestStreak: z.number().int().nonnegative(),
    /** Share of scheduled days done over the last 30 days, 0–1. Skipped days are excluded. */
    rate30d: z.number().min(0).max(1),
  }),
});
export type Habit = z.infer<typeof habitSchema>;

/** The whole habit: used both to create and to edit. */
export const habitInputSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome ao hábito').max(80),
  icon: z.string(),
  color: paletteColorSchema,
  areaId: idSchema.nullish(),
  weekdays: z.array(z.number().int().min(0).max(6)).min(1, 'Escolha pelo menos um dia'),
  suggestedTime: timeSchema.nullish(),
  targetType: habitTargetTypeSchema,
  targetValue: z.number().int().positive('Informe quanto por dia').max(100_000).nullish(),
  targetUnit: z.string().max(20).nullish(),
  notes: z.string().max(2000).nullish(),
  status: habitStatusSchema.optional(),
});
export type HabitInput = z.infer<typeof habitInputSchema>;

export const upsertCheckinInputSchema = z.object({
  status: z.enum(['done', 'skipped']),
  /** How much was done; empty means the whole target. */
  value: z.number().int().positive().nullish(),
});
export type UpsertCheckinInput = z.infer<typeof upsertCheckinInputSchema>;
