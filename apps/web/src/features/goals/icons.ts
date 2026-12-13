import {
  BookOpen,
  Briefcase,
  Camera,
  Car,
  Church,
  CodeXml,
  Dumbbell,
  GraduationCap,
  Heart,
  House,
  Languages,
  Music,
  PiggyBank,
  Plane,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { createElement } from 'react';

/** Os ícones que um objetivo pode ter. A API guarda só o nome. */
export const GOAL_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  target: { icon: Target, label: 'Alvo' },
  plane: { icon: Plane, label: 'Viagem' },
  money: { icon: PiggyBank, label: 'Dinheiro' },
  home: { icon: House, label: 'Casa' },
  car: { icon: Car, label: 'Carro' },
  work: { icon: Briefcase, label: 'Trabalho' },
  code: { icon: CodeXml, label: 'Código' },
  study: { icon: GraduationCap, label: 'Estudo' },
  languages: { icon: Languages, label: 'Idiomas' },
  book: { icon: BookOpen, label: 'Livro' },
  dumbbell: { icon: Dumbbell, label: 'Saúde' },
  heart: { icon: Heart, label: 'Coração' },
  church: { icon: Church, label: 'Fé' },
  camera: { icon: Camera, label: 'Foto' },
  music: { icon: Music, label: 'Música' },
  trophy: { icon: Trophy, label: 'Conquista' },
};

/** O ícone de um objetivo; um nome desconhecido cai no padrão. */
export function GoalIcon({ name, className }: { name: string; className?: string }) {
  return createElement(GOAL_ICONS[name]?.icon ?? Target, { className, 'aria-hidden': true });
}
