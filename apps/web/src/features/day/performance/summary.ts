import { MOOD_LABELS, type Mood, type Performance, type PerformanceDay } from '@ritmo/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { fromDateKey } from '@/lib/dates';

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/** "Quinta, 10 de dezembro: 2 tarefas concluídas, 1 compromisso, humor Bom" */
export function describeDay(day: PerformanceDay) {
  const date = format(fromDateKey(day.date), "EEEE, d 'de' MMMM", { locale: ptBR });
  const parts = [plural(day.tasksDone, 'tarefa concluída', 'tarefas concluídas')];
  if (day.events > 0) parts.push(plural(day.events, 'compromisso', 'compromissos'));
  if (day.mood) parts.push(`humor ${MOOD_LABELS[day.mood]}`);
  return `${date.charAt(0).toUpperCase()}${date.slice(1)}: ${parts.join(', ')}`;
}

/** Compara sem julgar: diz quanto mudou, não se isso é bom ou ruim. */
export function comparison(data: Performance, period: 'semana' | 'mes') {
  const total = data.days.reduce((sum, day) => sum + day.tasksDone, 0);
  const diff = total - data.previousTasksDone;
  const previous = period === 'semana' ? 'na semana anterior' : 'no mês anterior';
  const until = data.comparedToDate ? ', até o mesmo dia' : '';
  const change =
    diff === 0 ? 'O mesmo que' : `${Math.abs(diff)} a ${diff > 0 ? 'mais' : 'menos'} que`;
  return `${change} ${previous}${until}`;
}

/** O dia com mais tarefas concluídas; nulo se nada foi concluído. Empate fica com o primeiro. */
export function busiestDay(days: PerformanceDay[]) {
  return days.reduce<PerformanceDay | null>(
    (best, day) => (day.tasksDone > (best?.tasksDone ?? 0) ? day : best),
    null,
  );
}

/** O humor que mais apareceu; nulo sem registro ou em caso de empate, para não escolher por ninguém. */
export function commonMood(days: PerformanceDay[]): Mood | null {
  const counts = new Map<Mood, number>();
  for (const { mood } of days) if (mood) counts.set(mood, (counts.get(mood) ?? 0) + 1);
  const max = Math.max(0, ...counts.values());
  const winners = [...counts].filter(([, count]) => count === max);
  return winners.length === 1 ? winners[0]![0] : null;
}

/** Intensidade de 0 (nada) a 4 (o máximo do período). */
export function heatLevel(value: number, max: number) {
  return value <= 0 ? 0 : Math.ceil((value / max) * 4);
}
