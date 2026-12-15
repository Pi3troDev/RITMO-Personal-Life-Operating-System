import {
  studySessionInputSchema,
  type StudySession,
  type StudyTopic,
  type StudyTrack,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useDeleteSession, useSaveSession } from './api';
import { DATE_MIN, Field, FormDialog, NativeSelect } from './form-dialog';
import { TopicOptions } from './topic-options';

const QUICK_MINUTES = [15, 25, 45, 60];

export interface SessionDraft {
  trackId?: string | null;
  topicId?: string | null;
  minutes?: number;
  title?: string;
}

/** Registra o que foi estudado (sem `session`) ou corrige um registro. */
export function SessionDialog({
  session,
  draft,
  tracks,
  topics,
  onClose,
  onSaved,
}: {
  session: StudySession | null;
  draft?: SessionDraft;
  tracks: StudyTrack[];
  topics: StudyTopic[];
  onClose: () => void;
  onSaved?: () => void;
}) {
  const start = session ?? draft ?? {};
  const today = todayKey();
  const [title, setTitle] = useState(start.title ?? '');
  const [trackId, setTrackId] = useState(start.trackId ?? '');
  const [topicId, setTopicId] = useState(start.topicId ?? '');
  const [minutes, setMinutes] = useState(start.minutes ? String(start.minutes) : '');
  const [date, setDate] = useState(session?.date ?? today);
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveSession();
  const remove = useDeleteSession();
  const fail = (e: unknown) => toast.error(errorMessage(e));
  const track = tracks.find((t) => t.id === trackId);
  const change = <T,>(set: (value: T) => void, value: T) => {
    set(value);
    setError(null);
  };

  function pickTopic(id: string) {
    change(setTopicId, id);
    const topic = topics.find((t) => t.id === id);
    if (!topic) return;
    setTrackId(topic.trackId);
    if (!title.trim()) setTitle(topic.title);
  }

  function submit() {
    const parsed = studySessionInputSchema.safeParse({
      title,
      trackId: trackId || null,
      topicId: topicId || null,
      date,
      minutes: minutes.trim() ? Number(minutes.replace(',', '.')) : undefined,
      notes: notes.trim(),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(
        issue?.path[0] === 'date' ? 'Informe a data.' : (issue?.message ?? 'Dados inválidos.'),
      );
      return;
    }
    if (parsed.data.date > today) {
      setError('A data não pode estar no futuro.');
      return;
    }
    save.mutate(
      { id: session?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(session ? 'Sessão salva.' : 'Sessão registrada.');
          onSaved?.();
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={session ? 'Editar sessão' : 'Registrar sessão'}
      description="O que você estudou e por quanto tempo."
      color={track?.color}
      submitLabel={session ? 'Salvar' : 'Registrar'}
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir esta sessão"
      onDelete={
        session ? () => remove.mutate(session.id, { onSuccess: onClose, onError: fail }) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="O que você estudou" htmlFor="session-title">
        <Input
          id="session-title"
          autoFocus={!session}
          maxLength={200}
          placeholder="Streams do Java"
          value={title}
          onChange={(e) => change(setTitle, e.target.value)}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Trilha (opcional)" htmlFor="session-track">
          <NativeSelect
            id="session-track"
            value={trackId}
            onChange={(e) => {
              change(setTrackId, e.target.value);
              setTopicId('');
            }}
          >
            <option value="">Sem trilha</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Tópico (opcional)" htmlFor="session-topic">
          <NativeSelect
            id="session-topic"
            value={topicId}
            onChange={(e) => pickTopic(e.target.value)}
          >
            <option value="">Sem tópico</option>
            <TopicOptions tracks={track ? [track] : tracks} topics={topics} keep={start.topicId} />
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Minutos" htmlFor="session-minutes">
          <Input
            id="session-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            value={minutes}
            onChange={(e) => change(setMinutes, e.target.value)}
          />
        </Field>
        <Field label="Dia" htmlFor="session-date">
          <Input
            id="session-date"
            type="date"
            min={DATE_MIN}
            max={today}
            value={date}
            onChange={(e) => change(setDate, e.target.value)}
          />
        </Field>
      </div>
      <div role="group" aria-label="Minutos prontos" className="flex flex-wrap gap-1.5">
        {QUICK_MINUTES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={minutes === String(value)}
            onClick={() => change(setMinutes, String(value))}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-medium tabular',
              minutes === String(value) &&
                'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_24%,transparent)]',
            )}
          >
            {value} min
          </button>
        ))}
      </div>

      <Field label="Anotações (opcional)" htmlFor="session-notes">
        <Textarea
          id="session-notes"
          rows={3}
          maxLength={4000}
          placeholder="O que ficou claro, o que ainda falta entender…"
          value={notes}
          onChange={(e) => change(setNotes, e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
