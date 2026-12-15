import type {
  Goal,
  StudyTopic,
  StudyTopicStatus,
  StudyTrack,
  StudyTrackStatus,
} from '@ritmo/shared';
import {
  CalendarPlus,
  Compass,
  ExternalLink,
  GraduationCap,
  Pencil,
  Play,
  Plus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar, ProgressRing } from '@/components/shared/progress';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGoals } from '@/features/goals/api';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import { showError, type StudyActions } from './actions';
import { useSaveTopic } from './api';
import { NativeSelect } from './form-dialog';
import {
  plannedText,
  TOPIC_STATUS_LABELS,
  topicInput,
  topicsDoneText,
  TRACK_STATUS_LABELS,
} from './summary';

function TopicRow({
  topic,
  today,
  actions,
}: {
  topic: StudyTopic;
  today: string;
  actions: StudyActions;
}) {
  const save = useSaveTopic();
  const done = topic.status === 'done';
  const when = done ? null : plannedText(topic.plannedFor, today);
  const change = (changes: Parameters<typeof topicInput>[1]) =>
    save.mutate({ id: topic.id, input: topicInput(topic, changes) }, { onError: showError });

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-card/70 p-2">
      <div className="min-w-0 flex-1 basis-40">
        <p className={cn('text-sm font-medium', done && 'text-muted-foreground line-through')}>
          {topic.title}
        </p>
        {when ? (
          <p
            className={cn(
              'text-xs tabular',
              topic.plannedFor! < today ? 'text-warning' : 'text-muted-foreground',
            )}
          >
            {when}
          </p>
        ) : null}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
        <NativeSelect
          aria-label={`Situação de ${topic.title}`}
          className="w-32"
          value={topic.status}
          disabled={save.isPending}
          onChange={(e) => change({ status: e.target.value as StudyTopicStatus })}
        >
          {Object.entries(TOPIC_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        {!done && topic.plannedFor !== today ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Planejar ${topic.title} para hoje`}
            title="Planejar para hoje"
            disabled={save.isPending}
            onClick={() => change({ plannedFor: today })}
          >
            <CalendarPlus aria-hidden />
          </Button>
        ) : null}
        {!done ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Iniciar o cronômetro em ${topic.title}`}
            title="Iniciar o cronômetro"
            onClick={() => actions.startTimer({ topicId: topic.id, trackId: topic.trackId })}
          >
            <Play aria-hidden />
          </Button>
        ) : null}
        {topic.link ? (
          <Button asChild variant="ghost" size="icon">
            <a
              href={topic.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Abrir o material de ${topic.title}`}
            >
              <ExternalLink aria-hidden />
            </a>
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Editar o tópico ${topic.title}`}
          onClick={() => actions.editTopic(topic)}
        >
          <Pencil aria-hidden />
        </Button>
      </div>
    </li>
  );
}

function AddTopic({ track }: { track: StudyTrack }) {
  const [title, setTitle] = useState('');
  const save = useSaveTopic();

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean || save.isPending) return;
    save.mutate(
      { trackId: track.id, input: { title: clean } },
      { onSuccess: () => setTitle(''), onError: showError },
    );
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        aria-label={`Novo tópico em ${track.name}`}
        placeholder="Novo tópico"
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Button type="submit" variant="outline" disabled={save.isPending || !title.trim()}>
        <Plus aria-hidden /> Tópico
      </Button>
    </form>
  );
}

function TrackCard({
  track,
  topics,
  goal,
  today,
  actions,
}: {
  track: StudyTrack;
  topics: StudyTopic[];
  goal?: Goal;
  today: string;
  actions: StudyActions;
}) {
  const [showDone, setShowDone] = useState(false);
  const target = track.weeklyTargetMinutes;
  const week = track.minutesThisWeek;
  const open = topics.filter((t) => t.status !== 'done');
  const finished = topics.filter((t) => t.status === 'done');
  const share = track.topicsTotal > 0 ? track.topicsDone / track.topicsTotal : 0;

  return (
    <li
      aria-label={track.name}
      style={paletteTone(track.color)}
      className={cn(
        'tinted flex flex-col gap-4 p-4 sm:p-5',
        track.status === 'paused' && 'opacity-75',
      )}
    >
      <div className="flex items-start gap-4">
        <ProgressRing
          value={target ? week / target : share}
          size={76}
          stroke={7}
          color="var(--tone)"
          label={
            target
              ? `${track.name}: ${formatDuration(week)} de ${formatDuration(target)} na semana`
              : `${track.name}: ${topicsDoneText(track.topicsDone, track.topicsTotal)}`
          }
        >
          {Math.round((target ? week / target : share) * 100)}%
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold leading-snug">{track.name}</h2>
          <p className="text-sm tabular">
            {target
              ? `${formatDuration(week)} de ${formatDuration(target)} na semana`
              : `${formatDuration(week)} nesta semana · sem meta`}
          </p>
          <p className="text-xs text-muted-foreground tabular">
            {formatDuration(track.minutesTotal)} no total
          </p>
          {goal ? (
            <Link
              to={`/objetivos?objetivo=${goal.id}`}
              className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Compass className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{goal.name}</span>
            </Link>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Editar a trilha ${track.name}`}
          onClick={() => actions.editTrack(track)}
        >
          <Pencil aria-hidden />
        </Button>
      </div>

      {track.description ? (
        <p className="text-sm text-muted-foreground">{track.description}</p>
      ) : null}

      <div>
        <p className="mb-1.5 text-xs text-muted-foreground tabular">
          {topicsDoneText(track.topicsDone, track.topicsTotal)}
        </p>
        <ProgressBar
          value={share * 100}
          color="var(--tone)"
          label={`Tópicos concluídos em ${track.name}`}
        />
      </div>

      {open.length > 0 ? (
        <ul className="space-y-1.5">
          {open.map((topic) => (
            <TopicRow key={topic.id} topic={topic} today={today} actions={actions} />
          ))}
        </ul>
      ) : null}
      {finished.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={showDone}
            onClick={() => setShowDone(!showDone)}
            className="self-start text-xs font-medium text-muted-foreground underline"
          >
            {showDone ? 'Esconder' : 'Mostrar'} concluídos ({finished.length})
          </button>
          {showDone ? (
            <ul className="space-y-1.5">
              {finished.map((topic) => (
                <TopicRow key={topic.id} topic={topic} today={today} actions={actions} />
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
      <div className="mt-auto">
        <AddTopic track={track} />
      </div>
    </li>
  );
}

export function PlanView({
  tracks,
  topics,
  today,
  actions,
}: {
  tracks: StudyTrack[];
  topics: StudyTopic[];
  today: string;
  actions: StudyActions;
}) {
  const [filter, setFilter] = useState<StudyTrackStatus>('active');
  const { data: goals } = useGoals();
  const statuses = (Object.keys(TRACK_STATUS_LABELS) as StudyTrackStatus[]).filter((status) =>
    tracks.some((t) => t.status === status),
  );
  const current = statuses.includes(filter) ? filter : (statuses[0] ?? 'active');
  const visible = tracks.filter((t) => t.status === current);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {statuses.length > 1 ? (
          <div role="group" aria-label="Quais trilhas mostrar" className="flex flex-wrap gap-2">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={current === status}
                onClick={() => setFilter(status)}
                className={cn(
                  'rounded-full border px-4 py-2 text-sm font-medium',
                  current === status
                    ? 'border-transparent bg-foreground text-background'
                    : 'hover:bg-muted',
                )}
              >
                {TRACK_STATUS_LABELS[status]}{' '}
                <span className="tabular opacity-60">
                  {tracks.filter((t) => t.status === status).length}
                </span>
              </button>
            ))}
          </div>
        ) : null}
        <Button className="ml-auto" onClick={() => actions.editTrack(null)}>
          <Plus aria-hidden /> Nova trilha
        </Button>
      </div>

      {tracks.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Nenhuma trilha ainda"
          description="Uma trilha é um assunto grande, com os tópicos que você quer estudar nele."
          action={
            <Button asChild variant="outline">
              <Link to="/estudos?visao=catalogo">Ver o que estudar</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid items-start gap-4 xl:grid-cols-2">
          {visible.map((track) => (
            <TrackCard
              key={track.id}
              track={track}
              topics={topics.filter((t) => t.trackId === track.id)}
              goal={goals?.find((g) => g.id === track.goalId)}
              today={today}
              actions={actions}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
