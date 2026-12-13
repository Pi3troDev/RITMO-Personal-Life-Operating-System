import type { Mood } from '@ritmo/shared';
import { Annoyed, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react';

/** Cada humor tem rosto e cor; o nome vai junto, então a cor nunca informa sozinha. Do melhor ao mais difícil. */
export const MOODS: Record<Mood, { icon: LucideIcon; tone: string }> = {
  great: { icon: Laugh, tone: 'var(--primary)' },
  good: { icon: Smile, tone: 'var(--sky)' },
  neutral: { icon: Meh, tone: 'var(--violet)' },
  hard: { icon: Frown, tone: 'var(--amber)' },
  very_hard: { icon: Annoyed, tone: 'var(--coral)' },
};
