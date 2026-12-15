import type { Dream } from '@ritmo/shared';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { fromDateKey, formatShortDate } from '@/lib/dates';

/** A data do sonho em palavras. Passar da data é um fato, não uma bronca. */
export function dreamDateText(
  dream: Pick<Dream, 'targetDate' | 'achievedAt'>,
  today = new Date(),
): string | null {
  if (dream.achievedAt) return `Realizado em ${formatShortDate(parseISO(dream.achievedAt))}`;
  if (!dream.targetDate) return null;
  const days = differenceInCalendarDays(fromDateKey(dream.targetDate), today);
  if (days === 0) return 'É hoje';
  if (days === 1) return 'Falta 1 dia';
  if (days > 1) return `Faltam ${days} dias`;
  return days === -1 ? 'A data foi ontem' : `A data foi há ${-days} dias`;
}

/** A foto começa em preto e branco e ganha cor com o progresso. */
export function photoFilter(progress: number): string {
  const gray = 1 - Math.max(0, Math.min(100, progress)) / 100;
  return `grayscale(${Math.round(gray * 100) / 100})`;
}
