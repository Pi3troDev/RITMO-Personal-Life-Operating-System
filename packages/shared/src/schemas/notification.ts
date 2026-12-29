/**
 * Notificações: os avisos que a API calcula na leitura e as preferências de quem os recebe.
 */
import { z } from 'zod';
import { dateSchema, timeSchema } from './common';

export const NOTIFICATION_LIMITS = { key: 80, perType: 20 } as const;

export const notificationTypeSchema = z.enum([
  'task',
  'event',
  'english',
  'habit',
  'bill',
  'goal',
  'finance_goal',
]);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

export const notificationSchema = z.object({
  /** Identifica o aviso dentro do período (dia, mês ou prazo). */
  key: z.string().min(1),
  type: notificationTypeSchema,
  title: z.string(),
  date: dateSchema,
  time: timeSchema.nullable(),
  overdue: z.boolean(),
  read: z.boolean(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationListSchema = z.object({
  today: dateSchema,
  items: z.array(notificationSchema),
  unread: z.number().int().min(0),
  truncated: z.boolean(),
});
export type NotificationList = z.infer<typeof notificationListSchema>;

export const markNotificationInputSchema = z.object({
  key: z.string().min(1).max(NOTIFICATION_LIMITS.key),
  state: z.enum(['read', 'dismissed']),
});
export type MarkNotificationInput = z.infer<typeof markNotificationInputSchema>;

export const notificationPreferencesSchema = z.object({
  tasks: z.boolean(),
  events: z.boolean(),
  english: z.boolean(),
  habits: z.boolean(),
  bills: z.boolean(),
  goals: z.boolean(),
  financeGoals: z.boolean(),
  /** A partir de que horário aparecem os lembretes do dia. */
  dayStart: timeSchema,
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
