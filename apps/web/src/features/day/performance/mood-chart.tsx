import { MOOD_LABELS, type Mood, type PerformanceDay } from '@ritmo/shared';
import { WEEKDAY_SHORT, fromDateKey } from '@/lib/dates';
import { MOODS } from '../moods';
import { Mark } from './mark';
import { describeDay } from './summary';

const LEVELS = Object.keys(MOODS) as Mood[];

/**
 * Humor ao longo do período: uma linha por humor, um ponto no dia em que ele foi registrado. A altura
 * carrega a informação; a cor só reforça.
 */
export function MoodChart({ days }: { days: PerformanceDay[] }) {
  if (!days.some((d) => d.mood)) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhum humor registrado neste período.
      </p>
    );
  }
  const columns = { gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` };
  const short = days.length <= 7;
  return (
    <div>
      {LEVELS.map((mood) => {
        const { icon: Icon, tone } = MOODS[mood];
        return (
          <div key={mood} className="flex items-center gap-2">
            <span className="flex w-7 shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:w-28">
              <Icon className="size-4 shrink-0" style={{ color: tone }} aria-hidden />
              <span className="max-sm:sr-only">{MOOD_LABELS[mood]}</span>
            </span>
            <div
              className="my-0.5 grid h-8 flex-1 items-center rounded-lg"
              style={{ ...columns, background: `color-mix(in oklab, ${tone} 9%, transparent)` }}
            >
              {days.map((day) =>
                day.mood === mood ? (
                  <Mark
                    key={day.date}
                    label={describeDay(day)}
                    className="flex h-8 items-center justify-center"
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full ring-card sm:size-4 sm:ring-2"
                      style={{ background: tone, boxShadow: `0 0 12px ${tone}` }}
                    />
                  </Mark>
                ) : (
                  <span key={day.date} />
                ),
              )}
            </div>
          </div>
        );
      })}
      <div aria-hidden className="flex gap-2 pt-1">
        <span className="w-7 shrink-0 sm:w-28" />
        <div className="grid flex-1 text-center text-[11px] text-muted-foreground" style={columns}>
          {days.map((day) => {
            const date = fromDateKey(day.date);
            const number = date.getDate();
            return (
              <span key={day.date} className="whitespace-nowrap">
                {short
                  ? WEEKDAY_SHORT[date.getDay()]
                  : number === 1 || number % 5 === 0
                    ? number
                    : ''}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
