import type { Habit, HabitCheckin } from '@ritmo/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Check, Moon } from 'lucide-react';
import { toast } from 'sonner';
import { fromDateKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useSetCheckin } from './api';
import { isExpected } from './summary';

/** O que um clique em um dia grava. */
export type Brush = 'done' | 'skipped';

/** Um dia de um hábito, na tabela do mês ou no calendário. Precisa de `--tone` em um ancestral. */
export function DayCell({
  habit,
  date,
  mark,
  brush,
  today,
  numbered = false,
  className,
}: {
  habit: Habit;
  date: string;
  mark: HabitCheckin | undefined;
  brush: Brush;
  today: string;
  /** Mostra o número do dia, como em um calendário. */
  numbered?: boolean;
  className?: string;
}) {
  const set = useSetCheckin();
  const status = mark?.status;
  const expected = isExpected(habit, date);
  const day = fromDateKey(date);
  const described =
    status === 'done'
      ? 'feito'
      : status === 'skipped'
        ? 'folga'
        : status === 'partial'
          ? `${mark?.value} de ${habit.targetValue}`
          : 'sem registro';
  const icon =
    status === 'done' ? (
      <Check className={numbered ? 'size-3.5' : 'size-4'} strokeWidth={3} aria-hidden />
    ) : status === 'skipped' ? (
      <Moon className="size-3.5" aria-hidden />
    ) : null;

  return (
    <button
      type="button"
      disabled={date > today}
      aria-label={`${habit.name}, ${format(day, "d 'de' MMMM", { locale: ptBR })}: ${described}`}
      // Clicar de novo no que já está marcado apaga.
      onClick={() =>
        set.mutate(
          { habit, date, status: status === brush ? null : brush },
          { onError: (e) => toast.error(errorMessage(e)) },
        )
      }
      className={cn(
        'flex items-center justify-center rounded-lg border text-[11px] font-semibold tabular transition-transform hover:scale-110 disabled:pointer-events-none disabled:opacity-25',
        status === 'done' && 'border-[var(--tone)] bg-[var(--tone)] text-background',
        status === 'partial' && 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_35%,transparent)]',
        status === 'skipped' && 'border-dashed border-muted-foreground/70 text-muted-foreground',
        !status && expected && 'border-[color-mix(in_oklab,var(--tone)_40%,transparent)] hover:bg-[color-mix(in_oklab,var(--tone)_18%,transparent)]',
        !status && !expected && 'border-transparent bg-foreground/[0.03]',
        numbered && 'flex-col gap-0.5 text-sm',
        numbered && date === today && 'ring-2 ring-foreground',
        className,
      )}
    >
      {numbered ? (
        <>
          <span>{day.getDate()}</span>
          {icon}
          {status === 'partial' ? <span className="text-[10px]">{mark?.value}</span> : null}
        </>
      ) : (
        (icon ?? (status === 'partial' ? mark?.value : null))
      )}
    </button>
  );
}
