import { GOAL_CATEGORY_LABELS, type Goal } from '@ritmo/shared';
import { CalendarClock, Check, ChevronRight, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useToggleMilestone } from './api';
import { GoalIcon } from './icons';
import { deadlineText, metricText, nextStep } from './summary';

/** O objetivo em um olhar: quanto andou, quanto falta e o próximo passo, a um toque. */
export function GoalCard({ goal, onOpen }: { goal: Goal; onOpen: () => void }) {
  const toggle = useToggleMilestone();
  const step = nextStep(goal);
  const deadline = deadlineText(goal);
  const metric = metricText(goal);
  const achieved = goal.status === 'completed';

  return (
    <li
      style={paletteTone(goal.color)}
      className={cn(
        'tinted flex flex-col gap-4 p-5 transition-transform hover:-translate-y-0.5',
        goal.status === 'paused' && 'opacity-70',
      )}
    >
      <button
        type="button"
        aria-label={`Abrir ${goal.name}`}
        onClick={onOpen}
        className="flex items-center gap-4 text-left"
      >
        <ProgressRing
          value={goal.progress / 100}
          size={78}
          stroke={7}
          color="var(--tone)"
          label={`${goal.name}: ${goal.progress}%`}
        >
          <span className="text-base">{goal.progress}%</span>
        </ProgressRing>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <GoalIcon name={goal.icon} className="size-3.5 text-[var(--tone)]" />
            {GOAL_CATEGORY_LABELS[goal.category]}
          </span>
          <span className="mt-0.5 block text-lg font-semibold leading-snug">{goal.name}</span>
          {metric ? <span className="block text-sm tabular">{metric}</span> : null}
          {achieved ? (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--tone)]">
              <Trophy className="size-3.5" aria-hidden /> Conquistado
            </span>
          ) : deadline ? (
            <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground tabular">
              <CalendarClock className="size-3.5" aria-hidden />
              {deadline}
            </span>
          ) : null}
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      {step && goal.status === 'active' ? (
        <button
          type="button"
          aria-label={`Concluir o marco ${step.title}`}
          onClick={() =>
            toggle.mutate(
              { goalId: goal.id, milestoneId: step.id, done: true },
              { onError: (e) => toast.error(errorMessage(e)) },
            )
          }
          className="group mt-auto flex items-center gap-3 rounded-xl border border-[color-mix(in_oklab,var(--tone)_35%,transparent)] bg-card/60 p-2.5 text-left"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[var(--tone)] text-[var(--tone)] group-hover:bg-[color-mix(in_oklab,var(--tone)_22%,transparent)]">
            <Check className="size-4 opacity-0 group-hover:opacity-100" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] text-muted-foreground">Próximo passo</span>
            <span className="block truncate text-sm font-medium">{step.title}</span>
          </span>
        </button>
      ) : null}
    </li>
  );
}
