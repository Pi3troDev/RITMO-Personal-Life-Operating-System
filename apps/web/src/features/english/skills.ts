import type { EnglishSkill } from '@ritmo/shared';
import { BookOpen, Headphones, Mic, PenLine, type LucideIcon } from 'lucide-react';

/** O ícone e a cor de cada habilidade. As cores são tokens do tema (claro e escuro). */
export const SKILL_STYLE: Record<EnglishSkill, { icon: LucideIcon; tone: string }> = {
  listening: { icon: Headphones, tone: 'var(--sky)' },
  reading: { icon: BookOpen, tone: 'var(--primary)' },
  speaking: { icon: Mic, tone: 'var(--coral)' },
  writing: { icon: PenLine, tone: 'var(--amber)' },
};
