import type { Habit } from '@ritmo/shared';
import { Flame } from 'lucide-react';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { formatPercent } from '@/lib/format';
import { HabitIcon } from '../icons';

/** Um anel por hábito, com os últimos 30 dias. Tocar abre o hábito. */
export function HabitRings({ habits, onOpen }: { habits: Habit[]; onOpen: (habit: Habit) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {habits.map((habit) => (
        <li key={habit.id} style={paletteTone(habit.color)}>
          <button
            type="button"
            onClick={() => onOpen(habit)}
            aria-label={`Abrir ${habit.name}`}
            className="tinted flex h-full w-full flex-col items-center gap-2 p-4 transition-transform hover:-translate-y-1"
          >
            <ProgressRing
              value={habit.stats.rate30d}
              size={84}
              stroke={8}
              color="var(--tone)"
              label={`${habit.name}: ${formatPercent(habit.stats.rate30d)} nos últimos 30 dias`}
            >
              <span className="text-lg">{formatPercent(habit.stats.rate30d)}</span>
            </ProgressRing>
            <span className="flex max-w-full items-center gap-1.5 text-sm font-semibold">
              <HabitIcon name={habit.icon} className="size-4 shrink-0 text-[var(--tone)]" />
              <span className="truncate">{habit.name}</span>
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground tabular">
              <Flame className="size-3.5 text-[var(--amber)]" aria-hidden />
              Recorde {habit.stats.bestStreak}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
