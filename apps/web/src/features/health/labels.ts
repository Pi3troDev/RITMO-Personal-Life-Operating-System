import type { MealKind, Sleep, Workout, WorkoutType } from '@ritmo/shared';

export const WORKOUT_TYPE: Record<WorkoutType, string> = {
  strength: 'Musculação',
  walk: 'Caminhada',
  cardio: 'Cardio',
  other: 'Outro',
};

/** Na ordem do dia. */
export const MEAL_KIND: Record<MealKind, string> = {
  breakfast: 'Café da manhã',
  lunch: 'Almoço',
  dinner: 'Jantar',
  snack: 'Lanche',
};

/** Do 1 ao 5. */
export const EFFORT = ['Muito leve', 'Leve', 'Moderado', 'Pesado', 'Muito pesado'] as const;
export const QUALITY = ['Muito ruim', 'Ruim', 'Regular', 'Boa', 'Muito boa'] as const;

/** Plano da semana: 1 = segunda … 7 = domingo. */
export const PLAN_WEEKDAYS = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
] as const;

export const formatMl = (ml: number) => `${ml.toLocaleString('pt-BR')} ml`;

export const formatKm = (meters: number) =>
  `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km`;

/** 450 → "7 h 30 min". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function workoutSummary(workout: Workout): string {
  return [
    formatDuration(workout.durationMinutes),
    workout.distanceMeters ? formatKm(workout.distanceMeters) : null,
    workout.effort ? `esforço ${EFFORT[workout.effort - 1]!.toLowerCase()}` : null,
    workout.notes || null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function sleepSummary(sleep: Sleep): string {
  const quality = sleep.quality ? ` · ${QUALITY[sleep.quality - 1]!.toLowerCase()}` : '';
  return `${sleep.bedTime} às ${sleep.wakeTime}${quality}`;
}
