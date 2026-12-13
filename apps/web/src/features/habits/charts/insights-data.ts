import type { Habit, HabitCheckin } from '@ritmo/shared';
import { addMonths, eachDayOfInterval, format, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { ruleFor } from '../summary';

/** O que era esperado e o que foi feito em um dia, somando os hábitos olhados. */
export interface DayTotal {
  date: string;
  expected: number;
  done: number;
  partial: number;
}

/** Feitos ÷ previstos de um conjunto de dias. */
export interface Share {
  expected: number;
  done: number;
}

/** De 0 a 1; nulo quando nada era previsto. */
export function rateOf({ expected, done }: Share) {
  return expected === 0 ? null : done / expected;
}

/** O primeiro dia que os gráficos olham: doze meses inteiros, contando o atual. */
export function insightsStart(today: string) {
  return toDateKey(startOfMonth(addMonths(fromDateKey(today), -11)));
}

/**
 * Mesma regra das sequências no servidor: só conta dia previsto, folga fica de fora e o dia de hoje
 * só entra depois de feito.
 */
export function dailyTotals(habits: Habit[], checkins: HabitCheckin[], today: string): DayTotal[] {
  const days = eachDayOfInterval({
    start: fromDateKey(insightsStart(today)),
    end: fromDateKey(today),
  }).map((day) => ({ day: day.getDay(), date: toDateKey(day), expected: 0, done: 0, partial: 0 }));
  const marks = new Map(checkins.map((c) => [`${c.habitId}|${c.date}`, c.status]));

  for (const habit of habits) {
    // Um dia registrado antes de o hábito existir puxa o começo para trás.
    let since = habit.schedule[0]?.from ?? today;
    for (const checkin of checkins) {
      if (checkin.habitId === habit.id && checkin.date < since) since = checkin.date;
    }
    for (const total of days) {
      if (total.date < since || !ruleFor(habit, total.date).includes(total.day)) continue;
      const status = marks.get(`${habit.id}|${total.date}`);
      if (status === 'skipped' || (total.date === today && status !== 'done')) continue;
      total.expected++;
      if (status === 'done') total.done++;
      if (status === 'partial') total.partial++;
    }
  }
  return days.map(({ date, expected, done, partial }) => ({ date, expected, done, partial }));
}

function add(into: Share, total: DayTotal) {
  into.expected += total.expected;
  into.done += total.done;
}

export function byMonth(totals: DayTotal[]) {
  const months = new Map<string, Share & { key: string; label: string; name: string }>();
  for (const total of totals) {
    const key = total.date.slice(0, 7);
    let month = months.get(key);
    if (!month) {
      const date = fromDateKey(total.date);
      month = {
        key,
        label: format(date, 'MMM', { locale: ptBR }),
        name: format(date, "MMMM 'de' yyyy", { locale: ptBR }),
        expected: 0,
        done: 0,
      };
      months.set(key, month);
    }
    add(month, total);
  }
  return [...months.values()];
}

/** Na ordem do resto do app, começando no domingo. */
export function byWeekday(totals: DayTotal[], since: string) {
  const week = Array.from({ length: 7 }, (_, day) => ({ day, expected: 0, done: 0 }));
  for (const total of totals) {
    if (total.date >= since) add(week[fromDateKey(total.date).getDay()]!, total);
  }
  return week;
}

/** O dia da semana com a maior taxa. Só responde quando há o que comparar. */
export function strongestDay(week: ReturnType<typeof byWeekday>) {
  const known = week.filter((d) => d.expected >= 2);
  if (known.length < 2) return null;
  const best = known.reduce((a, b) => (rateOf(b)! > rateOf(a)! ? b : a));
  return best.done > 0 ? best : null;
}

/** 0 a 4, para a intensidade da cor; nulo quando o dia não pedia nada. */
export function heatLevel({ expected, done, partial }: DayTotal) {
  if (expected === 0) return null;
  const score = (done + partial / 2) / expected;
  return score === 0 ? 0 : score <= 1 / 3 ? 1 : score <= 2 / 3 ? 2 : score < 1 ? 3 : 4;
}
