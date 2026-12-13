import type { Habit, HabitCheckin } from '@ritmo/shared';
import { addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { WEEKDAY_SHORT, fromDateKey, toDateKey } from '@/lib/dates';

/** Registros indexados por hábito e dia. */
export function indexCheckins(checkins: HabitCheckin[]) {
  return new Map(checkins.map((c) => [`${c.habitId}|${c.date}`, c]));
}

export type Marks = ReturnType<typeof indexCheckins>;

export function markOf(marks: Marks, habit: Habit, date: string) {
  return marks.get(`${habit.id}|${date}`);
}

/** O hábito esperava este dia? Antes de ser criado, ou pausado, não. */
export function isExpected(habit: Habit, date: string) {
  return (
    habit.status === 'active' &&
    date >= toDateKey(new Date(habit.createdAt)) &&
    habit.weekdays.includes(fromDateKey(date).getDay())
  );
}

/** Aparece no quadro de hoje: está previsto ou já foi registrado. */
export function isForDay(habit: Habit, marks: Marks, date: string) {
  return (
    Boolean(markOf(marks, habit, date)) ||
    (habit.status === 'active' && habit.weekdays.includes(fromDateKey(date).getDay()))
  );
}

/** Feitos ÷ previstos no dia, de 0 a 1. Folga sai da conta; nulo quando nada era previsto. */
export function dayRate(habits: Habit[], marks: Marks, date: string) {
  let expected = 0;
  let done = 0;
  for (const habit of habits) {
    const status = markOf(marks, habit, date)?.status;
    if (status === 'skipped' || (!status && !isExpected(habit, date))) continue;
    expected++;
    if (status === 'done') done++;
  }
  return expected === 0 ? null : done / expected;
}

/** "Dias úteis · 30 min por dia" */
export function describeHabit(habit: Habit) {
  const days = [...habit.weekdays].sort().join('');
  const when =
    days === '0123456'
      ? 'Todos os dias'
      : days === '12345'
        ? 'Dias úteis'
        : days === '06'
          ? 'Fim de semana'
          : habit.weekdays.map((d) => WEEKDAY_SHORT[d]).join(', ');
  const unit = habit.targetUnit ?? (habit.targetType === 'duration' ? 'min' : '');
  return habit.targetValue ? `${when} · ${habit.targetValue} ${unit} por dia` : when;
}

/** Quando o hábito aparece de novo, para quem não é de hoje. */
export function comesBack(habit: Habit, today: string) {
  if (habit.status !== 'active') return 'Pausado';
  for (let ahead = 1; ahead <= 7; ahead++) {
    const day = addDays(fromDateKey(today), ahead);
    if (habit.weekdays.includes(day.getDay())) {
      return ahead === 1 ? 'Volta amanhã' : `Volta ${format(day, 'EEEE', { locale: ptBR })}`;
    }
  }
  return 'Sem dia marcado';
}
