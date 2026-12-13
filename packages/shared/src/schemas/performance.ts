import { z } from 'zod';
import { moodSchema } from './day';

/** What happened in a period (week or month). Counts to inform: there is no score or goal. */
export const performanceSchema = z.object({
  from: z.string(),
  to: z.string(),
  days: z.array(
    z.object({
      date: z.string(),
      tasksDone: z.number().int(),
      events: z.number().int(),
      mood: moodSchema.nullable(),
    }),
  ),
  areas: z.array(z.object({ areaId: z.string().nullable(), tasksDone: z.number().int(), minutes: z.number().int() })),
  previousTasksDone: z.number().int(),
  /** The period is still running, so the previous one is counted only up to the same day. */
  comparedToDate: z.boolean(),
});
export type Performance = z.infer<typeof performanceSchema>;
export type PerformanceDay = Performance['days'][number];
