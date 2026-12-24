import type { HealthHistory, Meal, Sleep, Workout } from '@ritmo/shared';
import { useState } from 'react';
import { formatRelativeDay, formatShortDate, fromDateKey } from '@/lib/dates';
import { MealDialog, SleepDialog, WorkoutDialog } from './dialogs';
import {
  formatDuration,
  formatKm,
  formatMl,
  MEAL_KIND,
  sleepSummary,
  workoutSummary,
} from './labels';
import { Section } from './section';

type Open =
  | { kind: 'workout'; workout: Workout }
  | { kind: 'sleep'; sleep: Sleep }
  | { kind: 'meal'; meal: Meal };

/** Treinos por semana: responde "tenho mantido a frequência?". Uma cor só, com os números à vista. */
function Frequency({ history }: { history: HealthHistory }) {
  const goal = history.goals.weeklyWorkouts;
  const top = Math.max(goal ?? 0, ...history.weeks.map((week) => week.sessions), 1);
  const current = history.weeks.at(-1);
  return (
    <Section title="Treinos por semana">
      <ol className="flex h-36 items-end gap-2">
        {history.weeks.map((week) => {
          const start = formatShortDate(fromDateKey(week.start));
          const count = `${week.sessions} ${week.sessions === 1 ? 'treino' : 'treinos'}`;
          return (
            <li
              key={week.start}
              aria-label={`Semana de ${start}: ${count}`}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-xs tabular">{week.sessions}</span>
              <span
                aria-hidden
                className="w-full max-w-10 rounded-t-sm bg-primary"
                style={{
                  height: `${(week.sessions / top) * 65}%`,
                  minHeight: week.sessions ? 4 : 1,
                }}
              />
              <span className="text-[11px] whitespace-nowrap text-muted-foreground max-sm:hidden">
                {start}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-muted-foreground">
        {goal ? `Meta: ${goal} por semana. ` : ''}
        {current && current.sessions > 0
          ? `Nesta semana: ${formatDuration(current.minutes)}${
              current.distanceMeters ? ` e ${formatKm(current.distanceMeters)}` : ''
            }.`
          : 'Nenhum treino nesta semana.'}
      </p>
    </Section>
  );
}

function Entry({
  label,
  detail,
  onClick,
}: {
  label: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block min-h-8 w-full rounded-md text-left text-sm break-words outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:min-h-11"
    >
      <span className="font-medium">{label}</span>{' '}
      <span className="text-muted-foreground">{detail}</span>
    </button>
  );
}

export function HistoryView({ history }: { history: HealthHistory }) {
  const [open, setOpen] = useState<Open>();
  const close = () => setOpen(undefined);

  return (
    <div className="space-y-4">
      <Frequency history={history} />
      <Section title="Dias anotados">
        {history.days.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nada anotado neste período.</p>
        ) : (
          <ul className="divide-y">
            {history.days.map((day) => (
              <li
                key={day.date}
                className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8rem_1fr]"
              >
                <h3 className="text-sm font-semibold">
                  {formatRelativeDay(fromDateKey(day.date))}
                </h3>
                <div className="min-w-0">
                  {day.workouts.map((workout) => (
                    <Entry
                      key={workout.id}
                      label={workout.title}
                      detail={workoutSummary(workout)}
                      onClick={() => setOpen({ kind: 'workout', workout })}
                    />
                  ))}
                  {day.sleep ? (
                    <Entry
                      label={`Sono ${formatDuration(day.sleep.minutes)}`}
                      detail={sleepSummary(day.sleep)}
                      onClick={() => setOpen({ kind: 'sleep', sleep: day.sleep! })}
                    />
                  ) : null}
                  {day.meals.map((meal) => (
                    <Entry
                      key={meal.id}
                      label={MEAL_KIND[meal.kind]}
                      detail={meal.description}
                      onClick={() => setOpen({ kind: 'meal', meal })}
                    />
                  ))}
                  {day.waterMl ? (
                    <p className="text-sm">
                      <span className="font-medium">Água</span>{' '}
                      <span className="text-muted-foreground">{formatMl(day.waterMl)}</span>
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {open?.kind === 'workout' ? <WorkoutDialog workout={open.workout} onClose={close} /> : null}
      {open?.kind === 'sleep' ? <SleepDialog sleep={open.sleep} onClose={close} /> : null}
      {open?.kind === 'meal' ? <MealDialog meal={open.meal} onClose={close} /> : null}
    </div>
  );
}
