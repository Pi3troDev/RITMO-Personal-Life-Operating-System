import type {
  StudyDay,
  StudySession,
  StudySessionInput,
  StudyTopic,
  StudyTopicInput,
  StudyTopicStatus,
  StudyTrack,
  StudyTrackInput,
  StudyTrackStatus,
} from '@ritmo/shared';
import { differenceInCalendarDays, startOfWeek } from 'date-fns';
import { formatShortDate, fromDateKey, toDateKey } from '@/lib/dates';

export const TOPIC_STATUS_LABELS: Record<StudyTopicStatus, string> = {
  planned: 'Planejado',
  studying: 'Estudando',
  done: 'Concluído',
};

export const TRACK_STATUS_LABELS: Record<StudyTrackStatus, string> = {
  active: 'Em andamento',
  paused: 'Pausada',
  completed: 'Concluída',
};

const sameText = (a: string, b: string) =>
  a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'accent' }) === 0;

/** A trilha com este nome, sem ligar para maiúsculas. */
export function findTrack(tracks: StudyTrack[], name: string) {
  return tracks.find((track) => sameText(track.name, name));
}

/** O tópico com este título dentro da trilha. */
export function hasTopic(topics: StudyTopic[], trackId: string, title: string) {
  return topics.some((topic) => topic.trackId === trackId && sameText(topic.title, title));
}

// O PUT substitui tudo: partimos do que existe e trocamos só o que mudou.

export function trackInput(
  track: StudyTrack,
  changes: Partial<StudyTrackInput> = {},
): StudyTrackInput {
  const { name, description, color, goalId, weeklyTargetMinutes, status } = track;
  return { name, description, color, goalId, weeklyTargetMinutes, status, ...changes };
}

export function topicInput(
  topic: StudyTopic,
  changes: Partial<StudyTopicInput> = {},
): StudyTopicInput {
  const { title, status, plannedFor, link } = topic;
  return { title, status, plannedFor, link, ...changes };
}

export function sessionInput(session: StudySession): StudySessionInput {
  const { trackId, topicId, date, minutes, title, notes } = session;
  return { trackId, topicId, date, minutes, title, notes };
}

/** "Para hoje", "Atrasado desde 3 dez" ou "Para 20 dez". Atraso é um fato, não uma bronca. */
export function plannedText(plannedFor: string | null, today: string) {
  if (!plannedFor) return null;
  if (plannedFor === today) return 'Para hoje';
  const date = formatShortDate(fromDateKey(plannedFor));
  return plannedFor < today ? `Atrasado desde ${date}` : `Para ${date}`;
}

export interface StudyWeek {
  /** A segunda-feira da semana. */
  start: string;
  minutes: number;
}

/** Os dias somados por semana (segunda a domingo), do mais antigo para o mais novo. */
export function byWeek(days: StudyDay[]): StudyWeek[] {
  const weeks: StudyWeek[] = [];
  for (const day of days) {
    const start = toDateKey(startOfWeek(fromDateKey(day.date), { weekStartsOn: 1 }));
    const current = weeks.at(-1);
    if (current?.start === start) current.minutes += day.minutes;
    else weeks.push({ start, minutes: day.minutes });
  }
  return weeks;
}

/** 0 a 4, para o mapa: até 30 min, até 1h, até 2h e acima disso. */
export function heatLevel(minutes: number) {
  if (minutes <= 0) return 0;
  if (minutes <= 30) return 1;
  if (minutes <= 60) return 2;
  if (minutes <= 120) return 3;
  return 4;
}

/** "0 de 1 tópico concluído", "1 de 3 tópicos concluídos". */
export function topicsDoneText(done: number, total: number) {
  return `${done} de ${total} ${total === 1 ? 'tópico concluído' : 'tópicos concluídos'}`;
}

/** Quanto ainda resta da semana para a meta. */
export function weekLeftText(left: number) {
  if (left === 0) return 'Último dia da semana';
  return left === 1 ? 'Resta 1 dia na semana' : `Restam ${left} dias na semana`;
}

/** O que dizer da sequência: se hoje já entrou nela ou o que falta para ela seguir. */
export function streakText(streakDays: number, minutesToday: number) {
  if (minutesToday > 0) return 'Hoje já conta';
  return streakDays > 0 ? 'Estude hoje para continuar' : 'Estude hoje para começar';
}

/** Quantos dias a semana (segunda a domingo) ainda tem depois de hoje. */
export function daysLeftInWeek(today: string) {
  const date = fromDateKey(today);
  const monday = startOfWeek(date, { weekStartsOn: 1 });
  return 6 - differenceInCalendarDays(date, monday);
}
