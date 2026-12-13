import type { HabitInput } from '@ritmo/shared';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WORKDAYS = [1, 2, 3, 4, 5];

/** Começos prontos: um toque cria, e depois dá para ajustar o que quiser. */
export const HABIT_TEMPLATES: (HabitInput & { hint: string })[] = [
  { name: 'Ler', icon: 'book', color: 'amber', weekdays: EVERY_DAY, targetType: 'duration', targetValue: 20, targetUnit: 'min', hint: '20 min por dia' },
  { name: 'Beber água', icon: 'water', color: 'sky', weekdays: EVERY_DAY, targetType: 'quantity', targetValue: 8, targetUnit: 'copos', hint: '8 copos por dia' },
  { name: 'Academia', icon: 'dumbbell', color: 'coral', weekdays: [1, 3, 5], targetType: 'check', hint: 'Seg, qua e sex' },
  { name: 'Estudar inglês', icon: 'languages', color: 'pink', weekdays: WORKDAYS, targetType: 'duration', targetValue: 30, targetUnit: 'min', hint: '30 min nos dias úteis' },
  { name: 'Programar', icon: 'code', color: 'violet', weekdays: WORKDAYS, targetType: 'duration', targetValue: 60, targetUnit: 'min', hint: '1 h nos dias úteis' },
  { name: 'Devocional', icon: 'morning', color: 'jade', weekdays: EVERY_DAY, targetType: 'check', hint: 'Todos os dias' },
];
