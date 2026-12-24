import type { Habit } from '@ritmo/shared';
import { addMonths, eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns';
import { ArrowLeft, CalendarCheck, ChevronLeft, ChevronRight, Flame, Pencil, Percent, Trophy, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import { WEEKDAY_SHORT, formatMonth, toDateKey } from '@/lib/dates';
import { formatPercent } from '@/lib/format';
import { useHabitCheckins } from './api';
import { DayCell, type Brush } from './day-cell';
import { HabitTile } from './habit-board';
import { Insights } from './charts/insights';
import { describeHabit, indexCheckins, markOf } from './summary';

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="surface p-4">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5 text-[var(--tone)]" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular">{value}</dd>
    </div>
  );
}

const days = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** A página de um hábito: o registro de hoje, os números e o calendário dele. */
export function HabitDetail({
  habit,
  today,
  onBack,
  onEdit,
}: {
  habit: Habit;
  today: string;
  onBack: () => void;
  onEdit: () => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [brush, setBrush] = useState<Brush>('done');
  const todayMarks = indexCheckins(useHabitCheckins(today, today).data ?? []);
  const from = toDateKey(month);
  const to = toDateKey(endOfMonth(month));
  const monthCheckins = useHabitCheckins(from, to).data ?? [];
  const marks = indexCheckins(monthCheckins);
  const doneInMonth = monthCheckins.filter((c) => c.habitId === habit.id && c.status === 'done').length;
  const top = useRef<HTMLDivElement>(null);

  // Quem tocou em um cartão lá embaixo começa pelo topo.
  // As chaves importam: o Chrome devolve uma Promise, que o React tomaria por função de limpeza.
  useEffect(() => {
    void top.current?.scrollIntoView?.({ block: 'start' });
  }, []);

  return (
    <div ref={top} className="space-y-4" style={paletteTone(habit.color)}>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden /> Voltar
        </Button>
        <p className="text-sm text-muted-foreground">{describeHabit(habit)}</p>
        <Button variant="outline" className="ml-auto" onClick={onEdit}>
          <Pencil aria-hidden /> Editar
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-4">
          <ul>
            <HabitTile habit={habit} date={today} mark={markOf(todayMarks, habit, today)} />
          </ul>
          <dl className="grid grid-cols-2 gap-3">
            <Stat icon={Flame} label="Sequência" value={days(habit.stats.currentStreak)} />
            <Stat icon={Trophy} label="Recorde" value={days(habit.stats.bestStreak)} />
            <Stat icon={Percent} label="Últimos 30 dias" value={formatPercent(habit.stats.rate30d)} />
            <Stat icon={CalendarCheck} label="Feitos no mês" value={days(doneInMonth)} />
          </dl>
        </div>

        <section aria-labelledby="habit-calendar-title" className="surface p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}>
              <ChevronLeft aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Próximo mês"
              disabled={format(month, 'yyyy-MM') === today.slice(0, 7)}
              onClick={() => setMonth(addMonths(month, 1))}
            >
              <ChevronRight aria-hidden />
            </Button>
            <h2 id="habit-calendar-title" className="text-base font-semibold first-letter:uppercase">
              {formatMonth(month)}
            </h2>
            <Button
              variant={brush === 'skipped' ? 'default' : 'ghost'}
              size="sm"
              className="ml-auto"
              aria-pressed={brush === 'skipped'}
              onClick={() => setBrush(brush === 'done' ? 'skipped' : 'done')}
            >
              Marcar folgas
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_SHORT.map((label) => (
              <span key={label} aria-hidden className="text-[11px] text-muted-foreground">
                {label}
              </span>
            ))}
            {/* Vãos até o dia da semana em que o mês começa. */}
            {Array.from({ length: month.getDay() }, (_, i) => (
              <span key={i} aria-hidden />
            ))}
            {eachDayOfInterval({ start: month, end: endOfMonth(month) }).map((day) => {
              const date = toDateKey(day);
              return (
                <DayCell
                  key={date}
                  numbered
                  habit={habit}
                  date={date}
                  mark={markOf(marks, habit, date)}
                  brush={brush}
                  today={today}
                  className="aspect-square w-full"
                />
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {brush === 'done' ? 'Toque em um dia para marcar como feito.' : 'Toque em um dia para marcar folga.'}
          </p>
        </section>
      </div>
      <Insights habits={[habit]} />
    </div>
  );
}
