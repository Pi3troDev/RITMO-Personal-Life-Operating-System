import { createElement } from 'react';
import {
  Apple,
  BookOpen,
  CodeXml,
  Dumbbell,
  Footprints,
  GlassWater,
  GraduationCap,
  Heart,
  Languages,
  Moon,
  Music,
  PenLine,
  PiggyBank,
  Sparkles,
  Sun,
  Sunrise,
  type LucideIcon,
} from 'lucide-react';

/** Os ícones que um hábito pode ter. A API guarda só o nome. */
export const HABIT_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  book: { icon: BookOpen, label: 'Livro' },
  dumbbell: { icon: Dumbbell, label: 'Academia' },
  water: { icon: GlassWater, label: 'Água' },
  code: { icon: CodeXml, label: 'Código' },
  languages: { icon: Languages, label: 'Idiomas' },
  study: { icon: GraduationCap, label: 'Estudo' },
  walk: { icon: Footprints, label: 'Caminhada' },
  food: { icon: Apple, label: 'Alimentação' },
  sleep: { icon: Moon, label: 'Sono' },
  morning: { icon: Sunrise, label: 'Manhã' },
  sun: { icon: Sun, label: 'Sol' },
  heart: { icon: Heart, label: 'Coração' },
  write: { icon: PenLine, label: 'Escrita' },
  music: { icon: Music, label: 'Música' },
  money: { icon: PiggyBank, label: 'Dinheiro' },
  tidy: { icon: Sparkles, label: 'Organização' },
};

/** O ícone de um hábito; um nome desconhecido cai no padrão. */
export function HabitIcon({ name, className }: { name: string; className?: string }) {
  return createElement(HABIT_ICONS[name]?.icon ?? Sparkles, { className, 'aria-hidden': true });
}
