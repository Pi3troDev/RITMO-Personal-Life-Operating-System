import type { PerformanceDay } from '@ritmo/shared';
import { Flame } from 'lucide-react';
import { WEEKDAY_SHORT, fromDateKey, todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Mark } from './mark';
import { busiestDay, describeDay } from './summary';

/** Tarefas concluídas em cada dia. O dia mais cheio ganha outra cor e uma chama, como no resumo. */
export function DoneBars({
  days,
  selected,
  onSelect,
}: {
  days: PerformanceDay[];
  selected: string | null;
  onSelect: (date: string) => void;
}) {
  const max = Math.max(1, ...days.map((d) => d.tasksDone));
  const top = busiestDay(days)?.date;
  const today = todayKey();
  return (
    <ol className="grid min-h-56 flex-1 grid-cols-7 gap-1.5 sm:gap-2">
      {days.map((day) => {
        const date = fromDateKey(day.date);
        const tone = day.date === top ? 'var(--amber)' : 'var(--primary)';
        return (
          <li key={day.date} className="flex min-h-0 flex-col items-center gap-2">
            <Mark
              label={describeDay(day)}
              pressed={day.date === selected}
              onClick={() => onSelect(day.date)}
              className={cn(
                'group relative flex min-h-0 w-full flex-1 cursor-pointer flex-col items-center justify-end rounded-xl bg-foreground/[0.04] px-1 transition-colors hover:bg-foreground/[0.08]',
                day.date === selected && 'bg-foreground/[0.1] ring-2 ring-foreground/40',
              )}
            >
              {day.date === top ? (
                <Flame className="mb-0.5 size-4 text-[var(--amber)]" aria-hidden />
              ) : null}
              <span className="mb-1 text-sm font-semibold tabular">{day.tasksDone || ''}</span>
              <span
                className="w-full max-w-10 rounded-t-lg transition-transform duration-200 group-hover:scale-x-110"
                style={
                  day.tasksDone
                    ? {
                        // Sobra espaço para o número e a chama acima da barra mais alta.
                        height: `${(day.tasksDone / max) * 72}%`,
                        background: `linear-gradient(to top, color-mix(in oklab, ${tone} 45%, transparent), ${tone})`,
                        boxShadow: `0 0 18px -6px ${tone}`,
                      }
                    : { height: 3, background: 'var(--border)' }
                }
              />
            </Mark>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs text-muted-foreground',
                day.date === today && 'bg-foreground font-semibold text-background',
              )}
            >
              {WEEKDAY_SHORT[date.getDay()]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
