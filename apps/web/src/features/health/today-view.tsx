import type { HealthToday, Meal, MealKind, Workout } from '@ritmo/shared';
import { Minus, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { errorMessage } from '@/lib/http';
import { useAddWater } from './api';
import { MealDialog, SleepDialog, WorkoutDialog } from './dialogs';
import {
  formatDuration,
  formatMl,
  MEAL_KIND,
  sleepSummary,
  WORKOUT_TYPE,
  workoutSummary,
} from './labels';
import { Section } from './section';

const CUP_ML = 250;
const BOTTLE_ML = 500;

type Open =
  | { kind: 'workout'; workout: Workout | null }
  | { kind: 'sleep' }
  | { kind: 'meal'; meal: Meal | null; mealKind: MealKind };

const percent = (value: number, goal: number) => Math.min(100, Math.round((value * 100) / goal));

export function TodayView({ today }: { today: HealthToday }) {
  const [open, setOpen] = useState<Open>();
  const water = useAddWater();
  const { plan, workouts, waterMl, sleep, meals, week, goals } = today;
  const close = () => setOpen(undefined);

  const drink = (amountMl: number) =>
    water.mutate({ amountMl }, { onError: (error) => toast.error(errorMessage(error)) });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Section
        title="Treino de hoje"
        action={
          <Button
            size="sm"
            className="max-lg:h-11"
            onClick={() => setOpen({ kind: 'workout', workout: null })}
          >
            <Plus aria-hidden /> Registrar treino
          </Button>
        }
      >
        {plan ? (
          <div>
            <p className="text-lg font-semibold break-words">{plan.title}</p>
            <p className="text-xs text-muted-foreground">Planejado · {WORKOUT_TYPE[plan.type]}</p>
            {plan.details ? (
              <p className="mt-2 text-sm break-words whitespace-pre-line text-muted-foreground">
                {plan.details}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nada planejado para hoje.</p>
        )}
        {workouts.length ? (
          <ul aria-label="Feitos hoje" className="mt-3 divide-y border-t">
            {workouts.map((workout) => (
              <li key={workout.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{workout.title}</p>
                  <p className="text-xs break-words text-muted-foreground">
                    {workoutSummary(workout)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-lg:size-11"
                  aria-label={`Editar ${workout.title}`}
                  onClick={() => setOpen({ kind: 'workout', workout })}
                >
                  <Pencil aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-3 border-t pt-3">
          <p className="mb-2 text-sm">
            <span className="font-semibold tabular">{week.sessions}</span>
            {goals.weeklyWorkouts ? ` de ${goals.weeklyWorkouts}` : ''}{' '}
            {(goals.weeklyWorkouts ?? week.sessions) === 1 ? 'treino' : 'treinos'} nesta semana
            {week.minutes ? ` · ${formatDuration(week.minutes)}` : ''}
          </p>
          {goals.weeklyWorkouts ? (
            <Progress
              value={percent(week.sessions, goals.weeklyWorkouts)}
              aria-label="Meta da semana"
            />
          ) : null}
        </div>
      </Section>

      <Section title="Água">
        <p className="mb-3">
          <span className="text-3xl font-semibold tabular">{formatMl(waterMl)}</span>
          {goals.waterGoalMl ? (
            <span className="text-sm text-muted-foreground"> de {formatMl(goals.waterGoalMl)}</span>
          ) : null}
        </p>
        {goals.waterGoalMl ? (
          <Progress value={percent(waterMl, goals.waterGoalMl)} aria-label="Meta de água" />
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-11"
            disabled={water.isPending}
            onClick={() => drink(CUP_ML)}
          >
            <Plus aria-hidden /> Copo {CUP_ML} ml
          </Button>
          <Button
            variant="outline"
            className="h-11"
            disabled={water.isPending}
            onClick={() => drink(BOTTLE_ML)}
          >
            <Plus aria-hidden /> Garrafa {BOTTLE_ML} ml
          </Button>
          <Button
            variant="ghost"
            className="h-11"
            disabled={water.isPending || waterMl === 0}
            aria-label={`Tirar ${CUP_ML} ml`}
            onClick={() => drink(-CUP_ML)}
          >
            <Minus aria-hidden /> {CUP_ML} ml
          </Button>
        </div>
      </Section>

      <Section
        title="Sono desta noite"
        action={
          <Button
            variant="outline"
            size="sm"
            className="max-lg:h-11"
            onClick={() => setOpen({ kind: 'sleep' })}
          >
            {sleep ? 'Editar sono' : 'Anotar sono'}
          </Button>
        }
      >
        {sleep ? (
          <>
            <p className="text-3xl font-semibold tabular">{formatDuration(sleep.minutes)}</p>
            <p className="text-sm text-muted-foreground">{sleepSummary(sleep)}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Ainda não anotado.</p>
        )}
      </Section>

      <Section title="Refeições">
        <ul className="divide-y">
          {(Object.keys(MEAL_KIND) as MealKind[]).map((kind) => (
            <li key={kind} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{MEAL_KIND[kind]}</p>
                {meals
                  .filter((meal) => meal.kind === kind)
                  .map((meal) => (
                    <button
                      key={meal.id}
                      type="button"
                      className="block min-h-8 w-full rounded-md text-left text-sm break-words text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => setOpen({ kind: 'meal', meal, mealKind: kind })}
                    >
                      {meal.description}
                    </button>
                  ))}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="max-lg:size-11"
                aria-label={`Anotar ${MEAL_KIND[kind].toLowerCase()}`}
                onClick={() => setOpen({ kind: 'meal', meal: null, mealKind: kind })}
              >
                <Plus aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      </Section>

      {open?.kind === 'workout' ? (
        <WorkoutDialog workout={open.workout} plan={open.workout ? null : plan} onClose={close} />
      ) : null}
      {open?.kind === 'sleep' ? <SleepDialog sleep={sleep} onClose={close} /> : null}
      {open?.kind === 'meal' ? (
        <MealDialog meal={open.meal} kind={open.mealKind} onClose={close} />
      ) : null}
    </div>
  );
}
