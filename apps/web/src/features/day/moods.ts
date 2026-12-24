import type { Mood } from '@ritmo/shared';
import { Annoyed, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react';

/** Cada humor tem rosto e nome. Do melhor ao mais difícil. */
export const MOODS: Record<Mood, { icon: LucideIcon }> = {
  great: { icon: Laugh },
  good: { icon: Smile },
  neutral: { icon: Meh },
  hard: { icon: Frown },
  very_hard: { icon: Annoyed },
};
