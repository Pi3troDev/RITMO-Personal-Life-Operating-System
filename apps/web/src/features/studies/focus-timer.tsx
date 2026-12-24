import type { StudyTopic, StudyTrack } from '@ritmo/shared';
import { Flag, Pause, Play, Timer, X } from 'lucide-react';
import { useState } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { ProgressRing } from '@/components/shared/progress';
import { Button } from '@/components/ui/button';
import type { StudyActions } from './actions';
import { NativeSelect } from './form-dialog';
import {
  clearTimer,
  formatClock,
  pauseTimer,
  resumeTimer,
  useElapsed,
  useStudyTimer,
  type StudyTimer,
  type TimerTarget,
} from './timer';
import { TopicOptions } from './topic-options';

/** O anel dá uma volta a cada bloco de foco. */
const BLOCK_MS = 25 * 60_000;

function timerSubject(timer: StudyTimer, tracks: StudyTrack[], topics: StudyTopic[]) {
  const topic = topics.find((t) => t.id === timer.topicId);
  const track = tracks.find((t) => t.id === (topic?.trackId ?? timer.trackId));
  return { topic, track };
}

function Running({
  timer,
  tracks,
  topics,
  onFinish,
}: {
  timer: StudyTimer;
  tracks: StudyTrack[];
  topics: StudyTopic[];
  onFinish: () => void;
}) {
  const [discarding, setDiscarding] = useState(false);
  const elapsed = useElapsed(timer);
  const running = timer.startedAt !== null;
  const { topic, track } = timerSubject(timer, tracks, topics);
  const clock = formatClock(elapsed);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <ProgressRing
        value={(elapsed % BLOCK_MS) / BLOCK_MS}
        size={168}
        stroke={11}
        color="var(--tone)"
        label={`Tempo de foco: ${clock}`}
      >
        <span className="text-3xl">{clock}</span>
      </ProgressRing>
      <p className="min-w-0 max-w-full">
        <span className="block truncate font-semibold">
          {topic?.title ?? track?.name ?? 'Estudo livre'}
        </span>
        <span className="block text-xs text-muted-foreground" role="status">
          {running ? 'Contando' : 'Pausado'}
          {topic && track ? ` · ${track.name}` : ''}
        </span>
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={running ? pauseTimer : resumeTimer}>
          {running ? <Pause aria-hidden /> : <Play aria-hidden />}
          {running ? 'Pausar' : 'Continuar'}
        </Button>
        <Button onClick={onFinish}>
          <Flag aria-hidden /> Finalizar
        </Button>
        <Button
          variant={discarding ? 'destructive' : 'ghost'}
          onClick={() => (discarding ? clearTimer() : setDiscarding(true))}
        >
          <X aria-hidden /> {discarding ? 'Descartar o tempo' : 'Descartar'}
        </Button>
      </div>
    </div>
  );
}

function Idle({
  tracks,
  topics,
  onStart,
}: {
  tracks: StudyTrack[];
  topics: StudyTopic[];
  onStart: (target: TimerTarget) => void;
}) {
  const [choice, setChoice] = useState('');
  const active = tracks.filter((t) => t.status === 'active');

  function start() {
    const [kind, id] = choice.split(':');
    if (kind === 'topic') {
      const topic = topics.find((t) => t.id === id);
      onStart({ topicId: topic?.id ?? null, trackId: topic?.trackId ?? null });
    } else {
      onStart({ trackId: id ?? null });
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Ligue o cronômetro e estude. Ao finalizar, o tempo vira uma sessão.
      </p>
      <NativeSelect
        aria-label="O que vai estudar"
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
      >
        <option value="">Estudo livre</option>
        <TopicOptions tracks={active} topics={topics} prefix="topic:" />
        {active.length > 0 ? (
          <optgroup label="Só a trilha">
            {active.map((track) => (
              <option key={track.id} value={`track:${track.id}`}>
                {track.name}
              </option>
            ))}
          </optgroup>
        ) : null}
      </NativeSelect>
      <Button size="lg" className="w-full" onClick={start}>
        <Play aria-hidden /> Iniciar foco
      </Button>
    </div>
  );
}

/** Cronômetro de foco: iniciar, pausar, finalizar. */
export function FocusTimer({
  tracks,
  topics,
  actions,
}: {
  tracks: StudyTrack[];
  topics: StudyTopic[];
  actions: StudyActions;
}) {
  const timer = useStudyTimer();
  const color = timer ? timerSubject(timer, tracks, topics).track?.color : undefined;

  return (
    <section
      aria-labelledby="focus-title"
      className="surface p-5"
      style={paletteTone(color ?? 'violet')}
    >
      <h2 id="focus-title" className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Timer className="size-4 text-[var(--tone)]" aria-hidden />
        Cronômetro de foco
      </h2>
      {timer ? (
        <Running timer={timer} tracks={tracks} topics={topics} onFinish={actions.finishTimer} />
      ) : (
        <Idle tracks={tracks} topics={topics} onStart={actions.startTimer} />
      )}
    </section>
  );
}
