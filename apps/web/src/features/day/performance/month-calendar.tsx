import type { PerformanceDay } from '@ritmo/shared';
import { Flame } from 'lucide-react';
import { WEEKDAY_SHORT, fromDateKey, todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { MOODS } from '../moods';
import { Mark } from './mark';
import { busiestDay, describeDay, heatLevel } from './summary';

/** Uma cor só, do claro ao forte: mais intenso significa mais tarefas concluídas. */
const HEAT = [
  'color-mix(in oklab, var(--foreground) 3%, var(--card))',
  'color-mix(in oklab, var(--primary) 18%, var(--card))',
  'color-mix(in oklab, var(--primary) 34%, var(--card))',
  'color-mix(in oklab, var(--primary) 52%, var(--card))',
  'var(--primary)',
];

export function MonthCalendar({
  days,
  weekStartsOn,
  selected,
  onSelect,
}: {
  days: PerformanceDay[];
  weekStartsOn: 0 | 1;
  selected: string | null;
  onSelect: (date: string) => void;
}) {
  const max = Math.max(1, ...days.map((d) => d.tasksDone));
  const today = todayKey();
  const top = busiestDay(days)?.date;
  const blanks = days.length ? (fromDateKey(days[0]!.date).getDay() - weekStartsOn + 7) % 7 : 0;
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden className="pb-1 text-center text-xs text-muted-foreground">
            {WEEKDAY_SHORT[(i + weekStartsOn) % 7]}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} aria-hidden />
        ))}
        {days.map((day) => {
          const level = heatLevel(day.tasksDone, max);
          const mood = day.mood ? MOODS[day.mood] : null;
          return (
            <Mark
              key={day.date}
              label={describeDay(day)}
              pressed={day.date === selected}
              onClick={() => onSelect(day.date)}
              className={cn(
                'flex aspect-[4/5] cursor-pointer flex-col items-center justify-between rounded-xl border border-border/60 p-1 transition-transform hover:z-10 hover:scale-110 sm:aspect-[4/3]',
                day.date === today && 'border-foreground',
                day.date > today && 'opacity-45',
                day.date === selected && 'ring-2 ring-foreground',
              )}
              style={{
                background: HEAT[level],
                color: level === 4 ? 'var(--primary-foreground)' : undefined,
              }}
            >
              <span className="flex w-full items-center justify-between text-[11px] leading-none tabular opacity-80">
                {fromDateKey(day.date).getDate()}
                {day.date === top ? <Flame className="size-3" aria-hidden /> : null}
              </span>
              <span className="text-sm font-bold leading-none tabular sm:text-base">
                {day.tasksDone || ''}
              </span>
              {mood ? (
                <span
                  aria-hidden
                  className="flex size-4 items-center justify-center rounded-full bg-card"
                >
                  <mood.icon className="size-3.5" style={{ color: mood.tone }} />
                </span>
              ) : (
                <span aria-hidden className="size-4" />
              )}
            </Mark>
          );
        })}
      </div>
      <p
        aria-hidden
        className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground"
      >
        menos
        {HEAT.map((color) => (
          <span
            key={color}
            className="size-3 rounded-[3px] border border-border/60"
            style={{ background: color }}
          />
        ))}
        mais concluídas
      </p>
    </div>
  );
}
