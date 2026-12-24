import { differenceInMinutes, format } from 'date-fns';
import { formatShortDate, fromDateKey } from '@/lib/dates';

/** "12 nov", a partir da chave `AAAA-MM-DD`. */
export const day = (key: string) => formatShortDate(fromDateKey(key));

/** "2 d 3 h 15 min": só informa o tempo, sem comparar com meta nenhuma. */
export function elapsed(from: string, to: Date | string): string {
  const total = Math.max(0, differenceInMinutes(new Date(to), new Date(from)));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  return [days ? `${days} d` : '', days || hours ? `${hours} h` : '', `${total % 60} min`]
    .filter(Boolean)
    .join(' ');
}

/** O valor de um campo `datetime-local`, no horário do aparelho. */
export const toLocalInput = (instant: string) => format(new Date(instant), "yyyy-MM-dd'T'HH:mm");
