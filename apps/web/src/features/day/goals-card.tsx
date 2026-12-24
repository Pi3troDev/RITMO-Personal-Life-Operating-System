import { ArrowUpRight, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { useGoals } from '@/features/goals/api';
import { GoalIcon } from '@/features/goals/icons';
import { metricText, nextStep } from '@/features/goals/summary';

/** Para onde o dia aponta: os objetivos em andamento e o próximo passo de cada um. */
export function GoalsCard() {
  const { data } = useGoals();
  const active = (data ?? []).filter((g) => g.status === 'active').slice(0, 3);
  if (active.length === 0) return null;

  return (
    <section aria-labelledby="day-goals-title" className="surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="day-goals-title" className="flex items-center gap-2 text-sm font-semibold">
          <Compass className="size-4 text-muted-foreground" aria-hidden />
          Seus objetivos
        </h2>
        <Link
          to="/objetivos"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Ver objetivos
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {active.map((goal) => {
          const step = nextStep(goal);
          return (
            <li key={goal.id} className="min-w-0" style={paletteTone(goal.color)}>
              <Link
                to={`/objetivos?objetivo=${goal.id}`}
                className="block h-full rounded-xl border border-border p-3 transition-colors hover:bg-accent"
              >
                <span className="flex items-center gap-2">
                  <GoalIcon name={goal.icon} className="size-4 shrink-0 text-[var(--tone)]" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{goal.name}</span>
                  <span className="text-sm font-semibold tabular">{goal.progress}%</span>
                </span>
                <ProgressBar
                  value={goal.progress}
                  color="var(--tone)"
                  className="mt-2"
                  label={`Progresso de ${goal.name}`}
                />
                <span className="mt-2 block truncate text-xs text-muted-foreground">
                  {step ? `Próximo: ${step.title}` : (metricText(goal) ?? 'Sem próximo passo anotado')}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
