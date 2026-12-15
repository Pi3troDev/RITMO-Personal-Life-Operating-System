/**
 * Estudos no modo demonstração: dados de exemplo e as contas que a API faz (totais, semana,
 * sequência e resumo). As rotas ficam em `handlers.ts`.
 */
import type {
  StudySession,
  StudySummary,
  StudyTopic,
  StudyTopicStatus,
  StudyTrack,
} from '@ritmo/shared';
import { addDays, format, startOfWeek, subDays } from 'date-fns';
import { fromDateKey } from '@/lib/dates';

/** O que se guarda da trilha; os totais são calculados na leitura. */
export type StudyTrackRecord = Omit<
  StudyTrack,
  'minutesTotal' | 'minutesThisWeek' | 'topicsTotal' | 'topicsDone'
>;

export interface StudyDb {
  studyTracks: StudyTrackRecord[];
  studyTopics: StudyTopic[];
  studySessions: StudySession[];
}

const key = (d: Date) => format(d, 'yyyy-MM-dd');

const total = (sessions: StudySession[]) => sessions.reduce((sum, s) => sum + s.minutes, 0);

/** As sessões da semana (segunda a domingo) em que cai `date`. */
function weekSessions(db: StudyDb, date: string) {
  const monday = startOfWeek(fromDateKey(date), { weekStartsOn: 1 });
  const from = key(monday);
  const to = key(addDays(monday, 6));
  return db.studySessions.filter((s) => s.date >= from && s.date <= to);
}

export function studyTrackView(db: StudyDb, track: StudyTrackRecord, date: string): StudyTrack {
  const topics = db.studyTopics.filter((t) => t.trackId === track.id);
  const own = (s: StudySession) => s.trackId === track.id;
  return {
    ...track,
    minutesTotal: total(db.studySessions.filter(own)),
    minutesThisWeek: total(weekSessions(db, date).filter(own)),
    topicsTotal: topics.length,
    topicsDone: topics.filter((t) => t.status === 'done').length,
  };
}

/** Mais recentes primeiro. */
export function studySessionsBetween(db: StudyDb, from: string, to: string) {
  return db.studySessions
    .filter((s) => s.date >= from && s.date <= to)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function studySummary(db: StudyDb, date: string): StudySummary {
  const end = fromDateKey(date);
  const minutesByDay = new Map<string, number>();
  for (const session of db.studySessions) {
    minutesByDay.set(session.date, (minutesByDay.get(session.date) ?? 0) + session.minutes);
  }

  let streakDays = 0;
  // Hoje sem sessão ainda não quebra a sequência: o dia não acabou.
  let cursor = minutesByDay.has(date) ? end : subDays(end, 1);
  while (minutesByDay.has(key(cursor))) {
    streakDays += 1;
    cursor = subDays(cursor, 1);
  }

  return {
    date,
    minutesToday: minutesByDay.get(date) ?? 0,
    minutesThisWeek: total(weekSessions(db, date)),
    weeklyTargetMinutes: db.studyTracks
      .filter((t) => t.status === 'active')
      .reduce((sum, t) => sum + (t.weeklyTargetMinutes ?? 0), 0),
    streakDays,
    days: Array.from({ length: 84 }, (_, i) => {
      const day = key(subDays(end, 83 - i));
      return { date: day, minutes: minutesByDay.get(day) ?? 0 };
    }),
    sessionsToday: studySessionsBetween(db, date, date),
    plannedTopics: plannedTopics(db, date),
  };
}

/** Só de trilhas ativas; por data planejada (sem data por último) e depois por criação. */
function plannedTopics(db: StudyDb, date: string) {
  const active = new Set(db.studyTracks.filter((t) => t.status === 'active').map((t) => t.id));
  return db.studyTopics
    .filter(
      (t) =>
        active.has(t.trackId) &&
        t.status !== 'done' &&
        (t.status === 'studying' || (t.plannedFor !== null && t.plannedFor <= date)),
    )
    .sort(
      (a, b) =>
        (a.plannedFor ?? '9999').localeCompare(b.plannedFor ?? '9999') ||
        a.createdAt.localeCompare(b.createdAt),
    );
}

export function createStudyData(now: Date, rand: () => number): StudyDb {
  const day = (back: number) => key(subDays(now, back));
  const instant = (back: number) => subDays(now, back).toISOString();

  const track = (
    id: string,
    name: string,
    color: StudyTrack['color'],
    weeklyTargetMinutes: number | null,
    extra: Partial<StudyTrackRecord> = {},
  ): StudyTrackRecord => ({
    id,
    name,
    color,
    weeklyTargetMinutes,
    description: null,
    goalId: null,
    status: 'active',
    createdAt: instant(90),
    ...extra,
  });

  const studyTracks = [
    track('study-java', 'Java', 'coral', 180, {
      description: 'Base sólida para escrever a API do portfólio com segurança.',
      goalId: 'goal-portfolio',
    }),
    track('study-spring', 'Spring', 'green', 150, { goalId: 'goal-portfolio' }),
    track('study-aws', 'AWS e filas', 'amber', 90, {
      description: 'Entender a nuvem antes de publicar o projeto.',
    }),
    track('study-sql', 'SQL', 'sky', null, { status: 'paused' }),
  ];

  let topicCount = 0;
  const topic = (
    trackId: string,
    title: string,
    status: StudyTopicStatus,
    plannedBack: number | null = null,
    link: string | null = null,
  ): StudyTopic => ({
    id: `topic-${++topicCount}`,
    trackId,
    title,
    status,
    plannedFor: plannedBack === null ? null : day(plannedBack),
    link,
    completedAt: status === 'done' ? instant(8 + topicCount) : null,
    createdAt: instant(60),
  });

  const studyTopics = [
    topic('study-java', 'Classes, objetos e encapsulamento', 'done'),
    topic('study-java', 'Coleções: List, Set e Map', 'done'),
    topic('study-java', 'Streams e expressões lambda', 'studying', 0, 'https://dev.java/learn/'),
    topic('study-java', 'Exceções e tratamento de erros', 'planned', -3),
    topic('study-java', 'Concorrência e threads virtuais', 'planned'),
    topic('study-spring', 'Injeção de dependências', 'done'),
    topic('study-spring', 'Controllers REST e validação', 'studying'),
    topic('study-spring', 'Transações com @Transactional', 'planned', 2),
    topic('study-spring', 'Spring Security: filtros e autorização', 'planned'),
    topic('study-aws', 'IAM: usuários, papéis e políticas', 'done'),
    topic('study-aws', 'S3 para arquivos', 'planned', 0),
    topic('study-aws', 'Filas com SQS e fila de mensagens mortas', 'planned'),
    topic('study-sql', 'JOINs entre tabelas', 'done'),
    topic('study-sql', 'Índices e plano de execução', 'planned'),
  ];

  const studySessions: StudySession[] = [];
  const session = (
    back: number,
    trackId: string,
    title: string,
    minutes: number,
    topicId: string | null = null,
    notes = '',
  ) =>
    studySessions.push({
      id: `study-session-${studySessions.length + 1}`,
      trackId,
      topicId,
      date: day(back),
      minutes,
      title,
      notes,
      createdAt: instant(back),
    });

  const subjects: [string, string][] = [
    ['study-java', 'Exercícios de Java'],
    ['study-spring', 'Aula de Spring Boot'],
    ['study-java', 'Revisão de coleções'],
    ['study-aws', 'Curso de AWS'],
    ['study-sql', 'Consultas no banco do projeto'],
  ];
  // Histórico mais antigo, com folgas; os últimos 9 dias são seguidos.
  for (let back = 83; back >= 1; back -= 1) {
    if (back > 9 && rand() < 0.38) continue;
    const [trackId, title] = subjects[Math.floor(rand() * subjects.length)]!;
    const recent = back < 30 ? 15 : 0;
    session(back, trackId, title, 20 + recent + Math.round(rand() * 8) * 5);
  }
  session(0, 'study-java', 'Streams: filter e map', 35, 'topic-3', 'Falta praticar o collect.');

  return { studyTracks, studyTopics, studySessions };
}
