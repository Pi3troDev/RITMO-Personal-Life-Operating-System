import type { DayItem } from '@ritmo/shared';
import { ArrowUpRight, Check, Moon, Repeat } from 'lucide-react';
import { Link } from 'react-router';
import { paletteTone } from '@/components/shared/palette';
import { useHabits } from '@/features/habits/api';
import { HabitIcon } from '@/features/habits/icons';
import { cn } from '@/lib/utils';

/** Os hábitos do dia, para marcar sem sair do Meu Dia. */
export function HabitsCard({ items, onToggle }: { items: DayItem[]; onToggle: (item: DayItem) => void }) {
  const { data: habits } = useHabits();
  const own = items.filter((i) => i.kind === 'habit');
  if (own.length === 0) return null;
  const counted = own.filter((i) => i.status !== 'skipped');
  const done = counted.filter((i) => i.status === 'done').length;

  return (
    <section aria-labelledby="habits-title" className="surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="habits-title" className="flex items-center gap-2 text-sm font-semibold">
          <Repeat className="size-4 text-[var(--violet)]" aria-hidden />
          Hábitos de hoje
          <span className="font-normal text-muted-foreground tabular">
            {done}/{counted.length}
          </span>
        </h2>
        <Link to="/habitos" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          Ver hábitos
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ul className="flex flex-wrap gap-2">
        {own.map((item) => {
          const habit = habits?.find((h) => h.id === item.refId);
          const complete = item.status === 'done';
          const off = item.status === 'skipped';
          return (
            <li key={item.id} style={paletteTone(habit?.color ?? 'jade')}>
              <button
                type="button"
                onClick={() => onToggle(item)}
                aria-pressed={complete}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full border pl-1.5 pr-4 text-sm font-medium transition-all active:scale-95',
                  complete
                    ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_26%,transparent)]'
                    : 'border-border hover:border-[var(--tone)]',
                  off && 'opacity-60',
                )}
              >
                <span
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full',
                    complete
                      ? 'bg-[var(--tone)] text-background'
                      : 'bg-[color-mix(in_oklab,var(--tone)_20%,transparent)] text-[var(--tone)]',
                  )}
                >
                  {complete ? (
                    <Check className="size-4 animate-in zoom-in-50" strokeWidth={3} aria-hidden />
                  ) : off ? (
                    <Moon className="size-4" aria-hidden />
                  ) : (
                    <HabitIcon name={habit?.icon ?? 'tidy'} className="size-4" />
                  )}
                </span>
                {item.title}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
