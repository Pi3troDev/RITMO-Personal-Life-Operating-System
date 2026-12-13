import type { Habit, HabitCheckin } from '@ritmo/shared';
import { Check, ChevronRight, Flame, Minus, Moon, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useSetCheckin } from './api';
import { HabitIcon } from './icons';
import { comesBack, isForDay, markOf, type Marks } from './summary';

const FOOTER_BUTTON =
  'inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs text-muted-foreground hover:bg-foreground/10 hover:text-foreground';

const STEPPER =
  'flex size-10 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_oklab,var(--tone)_45%,transparent)] text-[var(--tone)] hover:bg-[color-mix(in_oklab,var(--tone)_18%,transparent)] disabled:opacity-35';

/**
 * O cartão de um hábito, com o registro de hoje. `note` diz quando ele volta, para os que não são do
 * dia; sem `onOpen` (dentro dos detalhes) não há para onde ir.
 */
export function HabitTile({
  habit,
  mark,
  date,
  note,
  onOpen,
}: {
  habit: Habit;
  mark: HabitCheckin | undefined;
  date: string;
  note?: string;
  onOpen?: () => void;
}) {
  const set = useSetCheckin();
  const done = mark?.status === 'done';
  const paused = habit.status !== 'active';
  const off = mark?.status === 'skipped';
  const target = habit.targetValue;
  const amount = off ? 0 : (mark?.value ?? 0);
  // Minutos andam de 5 em 5; contagem, de 1 em 1.
  const step = habit.targetType === 'duration' ? 5 : 1;
  const unit = habit.targetUnit ?? (habit.targetType === 'duration' ? 'min' : '');

  function record(status: 'done' | 'skipped' | null, value?: number) {
    set.mutate({ habit, date, status, value }, { onError: (e) => toast.error(errorMessage(e)) });
  }

  return (
    <li
      style={paletteTone(habit.color)}
      className={cn(
        'tinted flex flex-col gap-3 p-4 transition-transform duration-200 hover:-translate-y-0.5',
        done && 'border-[var(--tone)] shadow-[0_18px_40px_-22px_var(--tone)]',
        off && 'opacity-70',
        note && !mark && 'opacity-75',
      )}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--tone)_24%,transparent)] text-[var(--tone)]">
          <HabitIcon name={habit.icon} className="size-5" />
        </span>
        <button
          type="button"
          disabled={!onOpen}
          onClick={onOpen}
          aria-label={onOpen ? `Abrir ${habit.name}` : undefined}
          className="min-w-0 flex-1 text-left"
        >
          <h3 className="truncate text-base font-semibold leading-tight">{habit.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground tabular">
            {note ? (
              note
            ) : habit.stats.currentStreak > 0 ? (
              <>
                <Flame className="size-3.5 text-[var(--amber)]" aria-hidden />
                {habit.stats.currentStreak === 1 ? '1 dia seguido' : `${habit.stats.currentStreak} dias seguidos`}
              </>
            ) : (
              'Uma nova sequência começa hoje'
            )}
          </p>
        </button>
        {paused ? null : target === null ? (
          <button
            type="button"
            aria-pressed={done}
            aria-label={done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name} como feito`}
            onClick={() => record(done ? null : 'done')}
            className={cn(
              'flex size-14 shrink-0 items-center justify-center rounded-full border-2 transition-all active:scale-90',
              done
                ? 'border-[var(--tone)] bg-[var(--tone)] text-background shadow-[0_10px_24px_-8px_var(--tone)]'
                : 'border-dashed border-[var(--tone)] text-[var(--tone)] hover:bg-[color-mix(in_oklab,var(--tone)_18%,transparent)]',
            )}
          >
            {done ? (
              <Check className="size-7 animate-in zoom-in-50 duration-300" strokeWidth={3} aria-hidden />
            ) : (
              <Check className="size-5 opacity-40" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      {!paused && target !== null ? (
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={STEPPER}
            aria-label={`Diminuir ${habit.name}`}
            disabled={amount === 0}
            onClick={() => (amount - step > 0 ? record('done', amount - step) : record(null))}
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-pressed={done}
            aria-label={done ? `Desmarcar ${habit.name}` : `Completar ${habit.name}`}
            onClick={() => record(done ? null : 'done')}
            className="relative h-10 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground/10"
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 bg-[var(--tone)] transition-[width] duration-300"
              style={{ width: `${Math.min(100, (amount / target) * 100)}%`, opacity: done ? 1 : 0.55 }}
            />
            <span className={cn('relative flex items-center justify-center gap-1 text-sm font-semibold tabular', done && 'text-background')}>
              {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : null}
              {amount} de {target} {unit}
            </span>
          </button>
          <button
            type="button"
            className={STEPPER}
            aria-label={`Aumentar ${habit.name}`}
            onClick={() => record('done', amount + step)}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between">
        {paused || note ? (
          <span />
        ) : (
          <button type="button" className={FOOTER_BUTTON} onClick={() => record(off ? null : 'skipped')}>
            <Moon className="size-3.5" aria-hidden />
            {off ? 'Tirar a folga' : 'Folga hoje'}
          </button>
        )}
        {onOpen ? (
          <button type="button" className={FOOTER_BUTTON} aria-label={`Ver detalhes de ${habit.name}`} onClick={onOpen}>
            Ver detalhes
            <ChevronRight className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
    </li>
  );
}

/** Todos os hábitos: primeiro os de hoje, depois os de outros dias e os pausados. */
export function HabitBoard({
  habits,
  marks,
  date,
  onOpen,
}: {
  habits: Habit[];
  marks: Marks;
  date: string;
  onOpen: (habit: Habit) => void;
}) {
  const today = habits.filter((h) => isForDay(h, marks, date));
  const others = habits.filter((h) => !today.includes(h));
  const counted = today.filter((h) => markOf(marks, h, date)?.status !== 'skipped');
  const done = counted.filter((h) => markOf(marks, h, date)?.status === 'done').length;
  const left = counted.length - done;

  const grid = (list: Habit[], later: boolean) => (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((habit) => (
        <HabitTile
          key={habit.id}
          habit={habit}
          date={date}
          mark={markOf(marks, habit, date)}
          note={later ? comesBack(habit, date) : undefined}
          onOpen={() => onOpen(habit)}
        />
      ))}
    </ul>
  );

  return (
    <div className="space-y-6">
      <section aria-labelledby="today-habits-title" className="space-y-4">
        <div className="surface-hero flex items-center gap-5 p-5">
          <ProgressRing
            value={counted.length ? done / counted.length : 0}
            size={76}
            stroke={7}
            label={`${done} de ${counted.length} hábitos de hoje feitos`}
          >
            <span className="text-lg">
              {done}/{counted.length}
            </span>
          </ProgressRing>
          <div className="min-w-0">
            <h2 id="today-habits-title" className="text-lg font-semibold">
              Para hoje
            </h2>
            <p className="text-sm text-muted-foreground">
              {today.length === 0
                ? 'Nenhum hábito previsto para hoje.'
                : left === 0
                  ? 'Os de hoje estão todos registrados.'
                  : left === 1
                    ? 'Falta 1 para hoje.'
                    : `Faltam ${left} para hoje.`}
            </p>
          </div>
        </div>
        {today.length > 0 ? grid(today, false) : null}
      </section>
      {others.length > 0 ? (
        <section aria-labelledby="other-habits-title" className="space-y-3">
          <h2 id="other-habits-title" className="text-sm font-semibold text-muted-foreground">
            Em outros dias
          </h2>
          {grid(others, true)}
        </section>
      ) : null}
    </div>
  );
}
