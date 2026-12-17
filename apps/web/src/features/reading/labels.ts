import type { Book, BookStatus } from '@ritmo/shared';
import { formatShortDate, fromDateKey } from '@/lib/dates';

export const STATUS: Record<BookStatus, { label: string; tone: string }> = {
  reading: { label: 'Lendo', tone: 'var(--primary)' },
  want_to_read: { label: 'Quero ler', tone: 'var(--sky)' },
  paused: { label: 'Pausado', tone: 'var(--amber)' },
  finished: { label: 'Lido', tone: 'var(--violet)' },
};

/** Sugestões; a pessoa pode digitar outra. */
export const CATEGORIES = [
  'Arquitetura',
  'Boas práticas',
  'Java',
  'Banco de dados',
  'DevOps',
  'Cloud',
  'Carreira',
  'Produto',
  'Ficção',
  'Espiritualidade',
];

export function paceText(book: Book): string | null {
  if (!book.pagesPerDay || !book.estimatedFinish) return null;
  return `No seu ritmo (${book.pagesPerDay} pág./dia), termina por volta de ${formatShortDate(fromDateKey(book.estimatedFinish))}.`;
}
