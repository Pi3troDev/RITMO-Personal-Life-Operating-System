import { ArrowRight, CalendarRange } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { visibleDays, visibleRange } from '@/features/agenda/range';
import { useSession } from '@/features/auth/api';
import { WEEKDAY_SHORT, fromDateKey, todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { usePerformance } from '../api';
import { comparison, plural } from './summary';

/** Na aba Hoje: uma amostra da semana e o caminho para a semana e o mês completos. */
export function WeekPreview() {
  const { data: user } = useSession();
  const range = visibleRange(visibleDays('semana', new Date(), user?.weekStartsOn ?? 1));
  const { data } = usePerformance(range.from, range.to);
  if (!data) return null;

  const total = data.days.reduce((sum, d) => sum + d.tasksDone, 0);
  const max = Math.max(1, ...data.days.map((d) => d.tasksDone));
  const today = todayKey();

  return (
    <section
      aria-labelledby="week-preview-title"
      className="tinted flex flex-wrap items-center gap-x-8 gap-y-4 p-4 sm:p-5"
      style={{ '--tone': 'var(--primary)' } as React.CSSProperties}
    >
      <div className="min-w-0 flex-1 basis-56">
        <h2 id="week-preview-title" className="flex items-center gap-2 text-sm font-semibold">
          <CalendarRange className="size-4 text-primary" aria-hidden />
          Sua semana
        </h2>
        <p className="mt-2 text-2xl font-semibold leading-tight tabular">
          {plural(total, 'tarefa concluída', 'tarefas concluídas')}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {total === 0 && data.previousTasksDone === 0
            ? 'Conclua uma tarefa e ela aparece aqui.'
            : comparison(data, 'semana')}
        </p>
      </div>

      {/* Resumo visual; os números de cada dia estão na visão da semana. */}
      <div aria-hidden className="grid h-20 basis-56 grid-cols-7 gap-1.5 max-sm:grow">
        {data.days.map((day) => (
          <div key={day.date} className="flex min-h-0 flex-col items-center justify-end gap-1">
            <span
              className={cn(
                'w-full max-w-5 rounded-t-md',
                day.tasksDone ? 'bg-gradient-to-t from-primary/45 to-primary' : 'bg-border',
              )}
              style={{ height: day.tasksDone ? `${(day.tasksDone / max) * 70}%` : 2 }}
            />
            <span
              className={cn(
                'text-[11px] text-muted-foreground',
                day.date === today && 'font-bold text-foreground',
              )}
            >
              {WEEKDAY_SHORT[fromDateKey(day.date).getDay()]}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/meu-dia?visao=semana">
            Ver semana
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/meu-dia?visao=mes">Ver mês</Link>
        </Button>
      </div>
    </section>
  );
}
