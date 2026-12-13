import { Mark } from '@/features/day/performance/mark';
import { WEEKDAY_SHORT } from '@/lib/dates';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { rateOf, strongestDay, type byWeekday } from './insights-data';

/** Quanto de cada dia da semana costuma sair. O mais forte vai cheio; os outros, suaves. */
export function WeekdayBars({ week }: { week: ReturnType<typeof byWeekday> }) {
  const best = strongestDay(week);
  return (
    <ol className="grid h-48 grid-cols-7 gap-1.5">
      {week.map((day) => {
        const rate = rateOf(day);
        const strongest = day.day === best?.day;
        return (
          <li key={day.day} className="flex min-h-0 flex-col items-center gap-1.5">
            <Mark
              label={
                rate === null
                  ? `${WEEKDAY_SHORT[day.day]}: nada previsto`
                  : `${WEEKDAY_SHORT[day.day]}: ${formatPercent(rate)} (${day.done} de ${day.expected})`
              }
              className="flex min-h-0 w-full flex-1 flex-col items-center justify-end rounded-lg bg-foreground/[0.04]"
            >
              <span className={cn('mb-1 text-[11px] tabular', strongest ? 'font-bold' : 'text-muted-foreground')}>
                {rate === null ? '' : formatPercent(rate)}
              </span>
              <span
                className="w-full max-w-9 rounded-t"
                style={{
                  height: rate ? `${rate * 80}%` : 2,
                  background: strongest
                    ? 'var(--tone)'
                    : 'color-mix(in oklab, var(--tone) 45%, transparent)',
                }}
              />
            </Mark>
            <span className={cn('text-xs', strongest ? 'font-semibold' : 'text-muted-foreground')}>
              {WEEKDAY_SHORT[day.day]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
