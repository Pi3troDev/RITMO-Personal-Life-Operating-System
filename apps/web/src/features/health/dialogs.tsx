import {
  HEALTH_LIMITS,
  healthGoalsInputSchema,
  mealInputSchema,
  planDayInputSchema,
  sleepInputSchema,
  workoutInputSchema,
  type HealthGoals,
  type Meal,
  type MealKind,
  type PlanDay,
  type Sleep,
  type Workout,
  type WorkoutType,
} from '@ritmo/shared';
import { format, subDays } from 'date-fns';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import {
  useDeleteMeal,
  useDeletePlanDay,
  useDeleteSleep,
  useDeleteWorkout,
  useSaveGoals,
  useSaveMeal,
  useSavePlanDay,
  useSaveSleep,
  useSaveWorkout,
} from './api';
import { EFFORT, MEAL_KIND, PLAN_WEEKDAYS, QUALITY, WORKOUT_TYPE } from './labels';

/** Os formulários de Saúde. Cada um só é montado quando aberto, então começa sempre limpo. */

const numberOrNull = (text: string) =>
  text.trim() === '' ? null : Number(text.replace(',', '.'));

const minDate = () => format(subDays(new Date(), HEALTH_LIMITS.pastDays), 'yyyy-MM-dd');

/** Sucesso avisa e fecha; erro avisa e o formulário continua aberto. */
const done = (message: string, close: () => void) => ({
  onSuccess: () => {
    toast.success(message);
    close();
  },
  onError: (error: unknown) => toast.error(errorMessage(error)),
});

function DateField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="date"
        min={minDate()}
        max={todayKey()}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

function TypeField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: WorkoutType;
  onChange: (value: WorkoutType) => void;
}) {
  return (
    <Field label="Tipo" htmlFor={id}>
      <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value as WorkoutType)}>
        {(Object.keys(WORKOUT_TYPE) as WorkoutType[]).map((type) => (
          <option key={type} value={type}>
            {WORKOUT_TYPE[type]}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

function ScaleField({
  id,
  label,
  labels,
  value,
  onChange,
}: {
  id: string;
  label: string;
  labels: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Não informar</option>
        {labels.map((name, index) => (
          <option key={name} value={index + 1}>
            {name}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function WorkoutDialog({
  workout,
  plan,
  onClose,
}: {
  workout: Workout | null;
  /** Preenche um registro novo com o que está planejado para hoje. */
  plan?: PlanDay | null;
  onClose: () => void;
}) {
  const [date, setDate] = useState(workout?.date ?? todayKey());
  const [type, setType] = useState<WorkoutType>(workout?.type ?? plan?.type ?? 'walk');
  const [title, setTitle] = useState(workout?.title ?? plan?.title ?? '');
  const [minutes, setMinutes] = useState(workout ? String(workout.durationMinutes) : '');
  const [km, setKm] = useState(
    workout?.distanceMeters ? String(workout.distanceMeters / 1000).replace('.', ',') : '',
  );
  const [effort, setEffort] = useState(workout?.effort ? String(workout.effort) : '');
  const [notes, setNotes] = useState(workout?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveWorkout();
  const remove = useDeleteWorkout();

  function submit() {
    const distance = numberOrNull(km);
    const parsed = workoutInputSchema.safeParse({
      date: date || undefined,
      type,
      title: title.trim() || WORKOUT_TYPE[type],
      durationMinutes: numberOrNull(minutes) ?? undefined,
      distanceMeters: distance === null ? null : Math.round(distance * 1000),
      effort: numberOrNull(effort),
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    setError(null);
    save.mutate({ id: workout?.id, input: parsed.data }, done('Treino salvo.', onClose));
  }

  return (
    <FormDialog
      title={workout ? 'Editar treino' : 'Registrar treino'}
      description="Treino ou caminhada feitos."
      color="jade"
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir este registro"
      onDelete={
        workout ? () => remove.mutate(workout.id, done('Registro excluído.', onClose)) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid grid-cols-2 gap-3">
        <TypeField id="workout-type" value={type} onChange={setType} />
        <DateField id="workout-date" label="Data" value={date} onChange={setDate} />
      </div>
      <Field label="Nome (opcional)" htmlFor="workout-title">
        <Input
          id="workout-title"
          value={title}
          maxLength={HEALTH_LIMITS.title}
          placeholder={WORKOUT_TYPE[type]}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Duração (minutos)" htmlFor="workout-minutes">
          <Input
            id="workout-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={HEALTH_LIMITS.durationMinutes}
            autoFocus={!workout}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </Field>
        <Field label="Distância em km (opcional)" htmlFor="workout-km">
          <Input
            id="workout-km"
            inputMode="decimal"
            value={km}
            onChange={(e) => setKm(e.target.value)}
          />
        </Field>
      </div>
      <ScaleField
        id="workout-effort"
        label="Esforço"
        labels={EFFORT}
        value={effort}
        onChange={setEffort}
      />
      <Field label="Observação (opcional)" htmlFor="workout-notes">
        <Textarea
          id="workout-notes"
          rows={3}
          maxLength={HEALTH_LIMITS.notes}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function SleepDialog({ sleep, onClose }: { sleep: Sleep | null; onClose: () => void }) {
  const [date, setDate] = useState(sleep?.date ?? todayKey());
  const [bedTime, setBedTime] = useState(sleep?.bedTime ?? '');
  const [wakeTime, setWakeTime] = useState(sleep?.wakeTime ?? '');
  const [quality, setQuality] = useState(sleep?.quality ? String(sleep.quality) : '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveSleep();
  const remove = useDeleteSleep();

  function submit() {
    if (!date) {
      setError('Informe o dia em que você acordou.');
      return;
    }
    const parsed = sleepInputSchema.safeParse({ bedTime, wakeTime, quality: numberOrNull(quality) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    setError(null);
    save.mutate({ date, input: parsed.data }, done('Sono anotado.', onClose));
  }

  return (
    <FormDialog
      title={sleep ? 'Editar sono' : 'Anotar sono'}
      description="A noite que terminou no dia escolhido."
      color="jade"
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir esta noite"
      onDelete={
        sleep ? () => remove.mutate(sleep.date, done('Registro excluído.', onClose)) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      {/* Ao editar, o dia é a identidade da noite: não muda. */}
      {sleep ? null : (
        <DateField id="sleep-date" label="Acordei em" value={date} onChange={setDate} />
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dormi às" htmlFor="sleep-bed">
          <Input
            id="sleep-bed"
            type="time"
            value={bedTime}
            onChange={(e) => setBedTime(e.target.value)}
          />
        </Field>
        <Field label="Acordei às" htmlFor="sleep-wake">
          <Input
            id="sleep-wake"
            type="time"
            value={wakeTime}
            onChange={(e) => setWakeTime(e.target.value)}
          />
        </Field>
      </div>
      <ScaleField
        id="sleep-quality"
        label="Qualidade"
        labels={QUALITY}
        value={quality}
        onChange={setQuality}
      />
    </FormDialog>
  );
}

export function MealDialog({
  meal,
  kind: initialKind,
  onClose,
}: {
  meal: Meal | null;
  kind?: MealKind;
  onClose: () => void;
}) {
  const [date, setDate] = useState(meal?.date ?? todayKey());
  const [kind, setKind] = useState<MealKind>(meal?.kind ?? initialKind ?? 'breakfast');
  const [description, setDescription] = useState(meal?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveMeal();
  const remove = useDeleteMeal();

  function submit() {
    const parsed = mealInputSchema.safeParse({ date: date || undefined, kind, description });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    setError(null);
    save.mutate({ id: meal?.id, input: parsed.data }, done('Refeição anotada.', onClose));
  }

  return (
    <FormDialog
      title={meal ? 'Editar refeição' : 'Anotar refeição'}
      description="Só o que você comeu, do seu jeito."
      color="jade"
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir esta refeição"
      onDelete={
        meal ? () => remove.mutate(meal.id, done('Refeição excluída.', onClose)) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Refeição" htmlFor="meal-kind">
          <NativeSelect
            id="meal-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as MealKind)}
          >
            {(Object.keys(MEAL_KIND) as MealKind[]).map((key) => (
              <option key={key} value={key}>
                {MEAL_KIND[key]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <DateField id="meal-date" label="Data" value={date} onChange={setDate} />
      </div>
      <Field label="O que você comeu" htmlFor="meal-description">
        <Textarea
          id="meal-description"
          rows={3}
          autoFocus={!meal}
          maxLength={HEALTH_LIMITS.meal}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function PlanDayDialog({
  weekday,
  day,
  onClose,
}: {
  weekday: number;
  day: PlanDay | undefined;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(day?.title ?? '');
  const [type, setType] = useState<WorkoutType>(day?.type ?? 'strength');
  const [details, setDetails] = useState(day?.details ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSavePlanDay();
  const remove = useDeletePlanDay();

  function submit() {
    const parsed = planDayInputSchema.safeParse({ title, type, details });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    setError(null);
    save.mutate({ weekday, input: parsed.data }, done('Plano salvo.', onClose));
  }

  return (
    <FormDialog
      title={`Plano de ${PLAN_WEEKDAYS[weekday - 1]!.toLowerCase()}`}
      description="Vale para todas as semanas."
      color="jade"
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Deixar o dia sem treino"
      onDelete={day ? () => remove.mutate(weekday, done('Dia liberado.', onClose)) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Nome do treino" htmlFor="plan-title">
        <Input
          id="plan-title"
          autoFocus={!day}
          value={title}
          maxLength={HEALTH_LIMITS.title}
          placeholder="Treino A"
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <TypeField id="plan-type" value={type} onChange={setType} />
      <Field label="Exercícios (opcional)" htmlFor="plan-details">
        <Textarea
          id="plan-details"
          rows={5}
          maxLength={HEALTH_LIMITS.planDetails}
          placeholder="Um por linha"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function GoalsDialog({ goals, onClose }: { goals: HealthGoals; onClose: () => void }) {
  const [water, setWater] = useState(goals.waterGoalMl ? String(goals.waterGoalMl) : '');
  const [workouts, setWorkouts] = useState(
    goals.weeklyWorkouts ? String(goals.weeklyWorkouts) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const save = useSaveGoals();

  function submit() {
    const parsed = healthGoalsInputSchema.safeParse({
      waterGoalMl: numberOrNull(water),
      weeklyWorkouts: numberOrNull(workouts),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    setError(null);
    save.mutate(parsed.data, done('Metas salvas.', onClose));
  }

  return (
    <FormDialog
      title="Suas metas"
      description="Você escolhe os números. Deixe vazio para ficar sem meta."
      color="jade"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Água por dia (ml)" htmlFor="goal-water">
        <Input
          id="goal-water"
          type="number"
          inputMode="numeric"
          value={water}
          onChange={(e) => setWater(e.target.value)}
        />
      </Field>
      <Field label="Treinos por semana" htmlFor="goal-workouts">
        <Input
          id="goal-workouts"
          type="number"
          inputMode="numeric"
          value={workouts}
          onChange={(e) => setWorkouts(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
