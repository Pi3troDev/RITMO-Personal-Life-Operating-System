import type { ReviewType } from '@ritmo/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { fromDateKey } from '@/lib/dates';

/** "11 a 17 de março de 2024", "26 de fev a 3 de mar de 2024" ou "Março de 2024". */
export function periodLabel(type: ReviewType, start: string, end: string): string {
  const from = fromDateKey(start);
  const to = fromDateKey(end);
  const text = (date: Date, pattern: string) => format(date, pattern, { locale: ptBR });
  if (type === 'monthly') {
    const month = text(from, "MMMM 'de' yyyy");
    return month.charAt(0).toUpperCase() + month.slice(1);
  }
  if (from.getMonth() === to.getMonth()) return `${from.getDate()} a ${text(to, "d 'de' MMMM 'de' yyyy")}`;
  const first = text(from, from.getFullYear() === to.getFullYear() ? "d 'de' MMM" : "d 'de' MMM 'de' yyyy");
  return `${first} a ${text(to, "d 'de' MMM 'de' yyyy")}`;
}

export const MOOD_LABELS: Record<string, string> = {
  great: 'Muito bom',
  good: 'Bom',
  neutral: 'Neutro',
  hard: 'Difícil',
  very_hard: 'Muito difícil',
};

/** "1 dia", "2 dias". */
export function plural(amount: number, one: string, many: string): string {
  return `${amount} ${amount === 1 ? one : many}`;
}
