import type { StudySession, StudyTopic, StudyTrack } from '@ritmo/shared';
import { CalendarCheck, Lightbulb, ListTree, Plus, Timer, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import { Button } from '@/components/ui/button';
import { toDateKey } from '@/lib/dates';
import { useNow } from '@/lib/use-now';
import type { StudyActions } from './actions';
import { useStudySummary, useStudyTopics, useStudyTracks } from './api';
import { CatalogView } from './catalog-view';
import { EvolutionView } from './evolution-view';
import { PlanView } from './plan-view';
import { SessionDialog, type SessionDraft } from './session-dialog';
import {
  clearTimer,
  elapsedMinutes,
  elapsedMs,
  formatClock,
  pauseTimer,
  readTimer,
  startTimer,
  useElapsed,
  useStudyTimer,
  type StudyTimer,
} from './timer';
import { TodayView } from './today-view';
import { TopicDialog } from './topic-dialog';
import { TrackDialog } from './track-dialog';

type View = 'hoje' | 'plano' | 'evolucao' | 'catalogo';

const VIEWS: ViewTab<View>[] = [
  {
    value: 'hoje',
    label: 'Hoje',
    hint: 'Feito e planejado',
    icon: CalendarCheck,
    tone: 'var(--primary)',
    to: '/estudos',
  },
  {
    value: 'plano',
    label: 'Plano',
    hint: 'Trilhas e tópicos',
    icon: ListTree,
    tone: 'var(--sky)',
    to: '/estudos?visao=plano',
  },
  {
    value: 'evolucao',
    label: 'Evolução',
    hint: 'Seus gráficos',
    icon: TrendingUp,
    tone: 'var(--violet)',
    to: '/estudos?visao=evolucao',
  },
  {
    value: 'catalogo',
    label: 'O que estudar',
    hint: 'Sugestões',
    icon: Lightbulb,
    tone: 'var(--amber)',
    to: '/estudos?visao=catalogo',
  },
];

/** O que está aberto por cima da tela. */
type Open =
  | { kind: 'session'; session: StudySession | null; draft?: SessionDraft; fromTimer?: boolean }
  | { kind: 'track'; track: StudyTrack | null }
  | { kind: 'topic'; topic: StudyTopic };

/** Lembrete de que o cronômetro está ligado, quando se está em outra visão. */
function TimerPill({ timer }: { timer: StudyTimer }) {
  const clock = formatClock(useElapsed(timer));
  return (
    <Link
      to="/estudos"
      className="flex min-h-10 items-center gap-2 rounded-full border border-[var(--violet)] px-3 text-sm font-medium tabular"
    >
      <Timer className="size-4 text-[var(--violet)]" aria-hidden />
      <span className="sr-only">Voltar ao cronômetro: </span>
      {clock}
    </Link>
  );
}

export function StudiesPage() {
  // Atualiza o dia sozinho se a tela ficar aberta depois da meia-noite.
  const today = toDateKey(useNow());
  const [params, setParams] = useSearchParams();
  const requested = params.get('visao');
  const view: View = VIEWS.find((v) => v.value === requested)?.value ?? 'hoje';
  const [open, setOpen] = useState<Open>();
  const timer = useStudyTimer();
  const summary = useStudySummary(today);
  const tracks = useStudyTracks(today);
  const topics = useStudyTopics();
  const queries = [summary, tracks, topics];
  const failed = queries.find((q) => q.isError);
  const close = () => setOpen(undefined);

  const actions: StudyActions = {
    register: (draft) => setOpen({ kind: 'session', session: null, draft }),
    editSession: (session) => setOpen({ kind: 'session', session }),
    editTrack: (track) => setOpen({ kind: 'track', track }),
    editTopic: (topic) => setOpen({ kind: 'topic', topic }),
    startTimer: (target) => {
      // Um cronômetro por vez, para nenhum tempo se perder sem aviso.
      if (readTimer()) toast.info('Já há um cronômetro aberto. Finalize ou descarte antes.');
      else startTimer(target);
      if (view !== 'hoje') setParams({});
    },
    finishTimer: () => {
      pauseTimer();
      const current = readTimer();
      if (!current) return;
      // O tópico ou a trilha podem ter sido apagados enquanto o cronômetro corria.
      const topic = topics.data?.find((t) => t.id === current.topicId);
      const trackId = topic?.trackId ?? tracks.data?.find((t) => t.id === current.trackId)?.id;
      setOpen({
        kind: 'session',
        session: null,
        fromTimer: true,
        draft: {
          topicId: topic?.id ?? null,
          trackId: trackId ?? null,
          title: topic?.title ?? '',
          minutes: elapsedMinutes(elapsedMs(current, Date.now())),
        },
      });
    },
  };

  return (
    <>
      <PageHeader
        title="Estudos"
        description="O que você estudou, o que vem a seguir e o quanto já andou."
        actions={
          <>
            {timer && view !== 'hoje' ? <TimerPill timer={timer} /> : null}
            <Button onClick={() => actions.register()} disabled={!tracks.data || !topics.data}>
              <Plus aria-hidden /> Registrar sessão
            </Button>
          </>
        }
      />
      <div className="mb-6">
        <ViewTabs label="Visões dos Estudos" views={VIEWS} current={view} />
      </div>

      {failed ? (
        <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      ) : !summary.data || !tracks.data || !topics.data ? (
        <RowsSkeleton rows={4} />
      ) : view === 'plano' ? (
        <PlanView tracks={tracks.data} topics={topics.data} today={today} actions={actions} />
      ) : view === 'evolucao' ? (
        <EvolutionView summary={summary.data} tracks={tracks.data} actions={actions} />
      ) : view === 'catalogo' ? (
        <CatalogView tracks={tracks.data} topics={topics.data} />
      ) : (
        <TodayView
          summary={summary.data}
          tracks={tracks.data}
          topics={topics.data}
          actions={actions}
        />
      )}

      {open?.kind === 'session' ? (
        <SessionDialog
          session={open.session}
          draft={open.draft}
          tracks={tracks.data ?? []}
          topics={topics.data ?? []}
          onClose={close}
          onSaved={open.fromTimer ? clearTimer : undefined}
        />
      ) : null}
      {open?.kind === 'track' ? <TrackDialog track={open.track} onClose={close} /> : null}
      {open?.kind === 'topic' ? (
        <TopicDialog
          topic={open.topic}
          color={tracks.data?.find((t) => t.id === open.topic.trackId)?.color}
          onClose={close}
        />
      ) : null}
    </>
  );
}
