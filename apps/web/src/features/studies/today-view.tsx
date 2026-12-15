import type { StudySummary, StudyTopic, StudyTrack } from '@ritmo/shared';
import {
  CalendarPlus,
  Check,
  ExternalLink,
  Flame,
  GraduationCap,
  Lightbulb,
  ListChecks,
  Play,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import { showError, type StudyActions } from './actions';
import { useSaveTopic } from './api';
import { FocusTimer } from './focus-timer';
import { SessionList } from './session-list';
import { plannedText, topicInput } from './summary';

function WeekHero({ summary }: { summary: StudySummary }) {
  const { minutesToday, minutesThisWeek, weeklyTargetMinutes: target, streakDays } = summary;
  const left = target - minutesThisWeek;

  return (
    <section
      aria-label="Resumo de hoje"
      className="tinted flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6"
      style={paletteTone('sky')}
    >
      <ProgressRing
        value={target > 0 ? minutesThisWeek / target : 0}
        size={104}
        stroke={9}
        color="var(--tone)"
        label={
          target > 0
            ? `Semana: ${formatDuration(minutesThisWeek)} de ${formatDuration(target)}`
            : `Semana: ${formatDuration(minutesThisWeek)}, sem meta definida`
        }
      >
        <span className="text-lg">
          {target > 0 ? `${Math.round((minutesThisWeek / target) * 100)}%` : '—'}
        </span>
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">Estudado hoje</p>
        <p className="text-3xl font-semibold tabular">{formatDuration(minutesToday)}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {target === 0
            ? `${formatDuration(minutesThisWeek)} nesta semana. Defina uma meta numa trilha para acompanhar.`
            : left > 0
              ? `${formatDuration(minutesThisWeek)} de ${formatDuration(target)} na semana · faltam ${formatDuration(left)}`
              : `${formatDuration(minutesThisWeek)} na semana: meta alcançada.`}
        </p>
      </div>
      <p className="flex items-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--amber)_45%,var(--border))] px-3 py-1.5 text-sm font-medium">
        <Flame className="size-4 text-[var(--amber)]" aria-hidden />
        {streakDays === 0
          ? 'Comece uma sequência'
          : `${streakDays} ${streakDays === 1 ? 'dia seguido' : 'dias seguidos'}`}
      </p>
    </section>
  );
}

function PlannedCard({
  topic,
  track,
  today,
  actions,
}: {
  topic: StudyTopic;
  track?: StudyTrack;
  today: string;
  actions: StudyActions;
}) {
  const save = useSaveTopic();
  const when = plannedText(topic.plannedFor, today);
  const late = topic.plannedFor !== null && topic.plannedFor < today;
  const target = { topicId: topic.id, trackId: topic.trackId };

  return (
    <li style={paletteTone(track?.color ?? 'gray')} className="tinted flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{track?.name}</p>
          <p className="font-semibold leading-snug">{topic.title}</p>
          <p className="mt-1 text-xs">
            {topic.status === 'studying' ? (
              <span className="mr-2 font-semibold text-[var(--tone)]">Estudando</span>
            ) : null}
            {when ? (
              <span className={cn('tabular', late ? 'text-warning' : 'text-muted-foreground')}>
                {when}
              </span>
            ) : null}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Concluir o tópico ${topic.title}`}
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              { id: topic.id, input: topicInput(topic, { status: 'done' }) },
              { onSuccess: () => toast.success('Tópico concluído.'), onError: showError },
            )
          }
        >
          <Check aria-hidden />
        </Button>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button
          size="sm"
          aria-label={`Iniciar o cronômetro em ${topic.title}`}
          onClick={() => actions.startTimer(target)}
        >
          <Play aria-hidden /> Focar
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-label={`Registrar sessão de ${topic.title}`}
          onClick={() => actions.register({ ...target, title: topic.title })}
        >
          <Plus aria-hidden /> Registrar
        </Button>
        {topic.link ? (
          <Button asChild size="sm" variant="ghost">
            <a href={topic.link} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden /> Material
            </a>
          </Button>
        ) : null}
      </div>
    </li>
  );
}

/** Tópicos em aberto que ainda não entraram no dia: um toque traz para hoje. */
function Queue({
  topics,
  tracks,
  today,
}: {
  topics: StudyTopic[];
  tracks: StudyTrack[];
  today: string;
}) {
  const save = useSaveTopic();
  if (topics.length === 0) return null;
  return (
    <div className="mt-4">
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">Na fila</h3>
      <ul className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <li key={topic.id} style={paletteTone(tracks.find((t) => t.id === topic.trackId)!.color)}>
            <button
              type="button"
              aria-label={`Planejar ${topic.title} para hoje`}
              disabled={save.isPending}
              onClick={() =>
                save.mutate(
                  { id: topic.id, input: topicInput(topic, { plannedFor: today }) },
                  { onError: showError },
                )
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-left text-sm hover:border-[var(--tone)]"
            >
              <CalendarPlus className="size-4 shrink-0 text-[var(--tone)]" aria-hidden />
              {topic.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TodayView({
  summary,
  tracks,
  topics,
  actions,
}: {
  summary: StudySummary;
  tracks: StudyTrack[];
  topics: StudyTopic[];
  actions: StudyActions;
}) {
  const today = summary.date;
  const planned = summary.plannedTopics;
  const activeIds = new Set(tracks.filter((t) => t.status === 'active').map((t) => t.id));
  const queue = topics
    .filter(
      (topic) =>
        topic.status !== 'done' &&
        activeIds.has(topic.trackId) &&
        !planned.some((p) => p.id === topic.id),
    )
    .slice(0, 4);
  const firstVisit = tracks.length === 0 && summary.sessionsToday.length === 0;

  return (
    <div className="space-y-5">
      {firstVisit ? (
        <section aria-labelledby="welcome-title" className="surface-hero p-6">
          <GraduationCap className="size-7 text-primary" aria-hidden />
          <h2 id="welcome-title" className="mt-3 text-lg font-semibold">
            Comece escolhendo o que estudar
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pegue um assunto pronto ou crie a sua própria trilha. O cronômetro já funciona.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/estudos?visao=catalogo">
                <Lightbulb aria-hidden /> Ver sugestões
              </Link>
            </Button>
            <Button variant="outline" onClick={() => actions.editTrack(null)}>
              <Plus aria-hidden /> Criar trilha
            </Button>
          </div>
        </section>
      ) : (
        <WeekHero summary={summary} />
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <FocusTimer tracks={tracks} topics={topics} actions={actions} />

        <div className="min-w-0 space-y-5">
          <section aria-labelledby="done-title" className="surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="done-title" className="flex items-center gap-2 text-sm font-semibold">
                <ListChecks className="size-4 text-primary" aria-hidden />O que já estudei hoje
                <span className="font-normal text-muted-foreground tabular">
                  {formatDuration(summary.minutesToday)}
                </span>
              </h2>
              <Button variant="outline" size="sm" onClick={() => actions.register()}>
                <Plus aria-hidden /> Sessão
              </Button>
            </div>
            {summary.sessionsToday.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nada registrado hoje ainda. Quinze minutos já contam.
              </p>
            ) : (
              <SessionList
                sessions={summary.sessionsToday}
                tracks={tracks}
                onEdit={actions.editSession}
              />
            )}
          </section>

          <section aria-labelledby="planned-title">
            <h2 id="planned-title" className="mb-3 text-sm font-semibold">
              O que planejei estudar
            </h2>
            {planned.length === 0 ? (
              <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                Nada planejado para hoje. Escolha no{' '}
                <Link to="/estudos?visao=plano" className="font-medium text-primary underline">
                  seu plano
                </Link>{' '}
                ou em{' '}
                <Link to="/estudos?visao=catalogo" className="font-medium text-primary underline">
                  O que estudar
                </Link>
                .
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {planned.map((topic) => (
                  <PlannedCard
                    key={topic.id}
                    topic={topic}
                    track={tracks.find((t) => t.id === topic.trackId)}
                    today={today}
                    actions={actions}
                  />
                ))}
              </ul>
            )}
            <Queue topics={queue} tracks={tracks} today={today} />
          </section>
        </div>
      </div>
    </div>
  );
}
