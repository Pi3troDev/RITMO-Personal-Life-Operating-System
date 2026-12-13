import type { Habit } from '@ritmo/shared';
import { eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns';
import { Flame } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { WEEKDAY_INITIAL, toDateKey } from '@/lib/dates';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DayCell, type Brush } from './day-cell';
import { HabitIcon } from './icons';
import { dayRate, markOf, type Marks } from './summary';

const NAME_CELL = 'sticky left-0 z-10 bg-card pr-3 text-left';

export function MonthTable({
  habits,
  marks,
  month,
  today,
  brush,
  onOpen,
}: {
  habits: Habit[];
  marks: Marks;
  month: Date;
  today: string;
  brush: Brush;
  onOpen: (habit: Habit) => void;
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const scroller = useRef<HTMLDivElement>(null);
  const todayColumn = useRef<HTMLTableCellElement>(null);
  const monthKey = format(month, 'yyyy-MM');

  // Abre já mostrando o dia de hoje, mesmo na tela estreita.
  useEffect(() => {
    const box = scroller.current;
    const cell = todayColumn.current;
    if (box) box.scrollLeft = cell ? cell.offsetLeft - box.clientWidth + cell.offsetWidth * 2 : 0;
  }, [monthKey]);

  return (
    <div ref={scroller} className="relative overflow-x-auto pb-2 scrollbar-thin">
      <table className="w-full border-separate border-spacing-x-0.5 border-spacing-y-1 text-center">
        <thead>
          <tr>
            <th className={cn(NAME_CELL, 'w-44 min-w-36 text-xs font-medium text-muted-foreground')}>Hábito</th>
            {days.map((day) => {
              const isToday = toDateKey(day) === today;
              return (
                <th
                  key={day.getDate()}
                  ref={isToday ? todayColumn : undefined}
                  className={cn(
                    'min-w-6 rounded-lg py-1 max-sm:min-w-8 text-[11px] font-medium leading-tight text-muted-foreground tabular',
                    isToday && 'bg-foreground text-background',
                  )}
                >
                  <span aria-hidden className="block">
                    {WEEKDAY_INITIAL[day.getDay()]}
                  </span>
                  {day.getDate()}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {habits.map((habit) => {
            return (
              <tr key={habit.id} style={paletteTone(habit.color)}>
                <th scope="row" className={NAME_CELL}>
                  <button
                    type="button"
                    onClick={() => onOpen(habit)}
                    className="flex w-full max-w-44 items-center gap-2 rounded-lg pr-1 text-left hover:bg-muted/60"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] text-[var(--tone)]">
                      <HabitIcon name={habit.icon} className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{habit.name}</span>
                      <span className="flex items-center gap-1 whitespace-nowrap text-[11px] font-normal text-muted-foreground tabular">
                        {habit.status === 'paused' ? (
                          'Pausado'
                        ) : (
                          <>
                            {habit.stats.currentStreak > 0 ? (
                              <>
                                <Flame className="size-3 text-[var(--amber)]" aria-hidden />
                                <span title="Sequência atual">{habit.stats.currentStreak}</span>
                                <span aria-hidden>·</span>
                              </>
                            ) : null}
                            <span title="Feitos nos últimos 30 dias">{formatPercent(habit.stats.rate30d)} em 30 dias</span>
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                </th>
                {days.map((day) => {
                  const date = toDateKey(day);
                  return (
                    <td key={date}>
                      <DayCell
                        habit={habit}
                        date={date}
                        mark={markOf(marks, habit, date)}
                        brush={brush}
                        today={today}
                        className="mx-auto h-8 w-full min-w-6 max-w-9 max-sm:min-w-8"
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className={cn(NAME_CELL, 'text-xs font-medium text-muted-foreground')}>
              Do dia
            </th>
            {days.map((day) => {
              const date = toDateKey(day);
              const rate = date > today ? null : dayRate(habits, marks, date);
              return (
                <td key={date} title={rate === null ? undefined : formatPercent(rate)} className="align-bottom">
                  <div aria-hidden className="mx-auto flex h-9 w-3 items-end rounded-full bg-foreground/[0.06]">
                    <div className="w-full rounded-full bg-primary transition-[height] duration-300" style={{ height: `${(rate ?? 0) * 100}%` }} />
                  </div>
                  <span className="sr-only">{rate === null ? '' : formatPercent(rate)}</span>
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
