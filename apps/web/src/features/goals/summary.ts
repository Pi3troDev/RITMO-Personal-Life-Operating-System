import type { Goal } from '@ritmo/shared';
import { differenceInCalendarDays } from 'date-fns';
import { fromDateKey } from '@/lib/dates';
import { formatCurrency } from '@/lib/format';

/** O próximo marco em aberto, na ordem em que foram escritos. */
export function nextStep(goal: Goal) {
  return goal.milestones.find((m) => !m.done);
}

/** O prazo em palavras. Passou do prazo é um fato, não uma bronca. */
export function deadlineText(goal: Goal, today = new Date()) {
  if (!goal.targetDate) return null;
  const days = differenceInCalendarDays(fromDateKey(goal.targetDate), today);
  if (days === 0) return 'O prazo é hoje';
  if (days === 1) return 'Falta 1 dia';
  if (days > 1) return `Faltam ${days} dias`;
  return days === -1 ? 'O prazo foi ontem' : `O prazo foi há ${-days} dias`;
}

/** "R$ 1.250,00 de R$ 5.000,00" ou "4 de 12 livros". */
export function metricText(goal: Goal) {
  const metric = goal.metric;
  if (!metric) return null;
  if (metric.kind === 'money') {
    return `${formatCurrency(metric.current)} de ${formatCurrency(metric.target)}`;
  }
  const unit = metric.kind === 'hours' ? 'h' : metric.unit;
  return `${metric.current.toLocaleString('pt-BR')} de ${metric.target.toLocaleString('pt-BR')} ${unit}`.trim();
}
