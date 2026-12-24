import {
  devotionalInputSchema,
  savedVerseInputSchema,
  SPIRITUAL_LIMITS,
  type Devotional,
  type SavedVerse,
} from '@ritmo/shared';
import { Pencil, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import {
  useDeleteDevotional,
  useDeleteVerse,
  useDevotionals,
  useSaveDevotional,
  useSaveVerse,
  useVerses,
} from './api';
import { ConfirmDelete, Empty, FieldError, Loaded } from './common';
import { day } from './duration';

/** Montado com `key` por dia: o formulário sempre começa com o que já está salvo. */
function DevotionalForm({ date, saved }: { date: string; saved: Devotional | undefined }) {
  const [passage, setPassage] = useState(saved?.passage ?? '');
  const [message, setMessage] = useState(saved?.message ?? '');
  const [application, setApplication] = useState(saved?.application ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveDevotional();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = devotionalInputSchema.safeParse({ passage, message, application });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    setError(null);
    save.mutate(
      { date, input: parsed.data },
      { onSuccess: () => toast.success('Devocional salvo.') },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field label="Passagem" htmlFor="devotional-passage">
        <Input
          id="devotional-passage"
          placeholder="Salmos 23"
          maxLength={SPIRITUAL_LIMITS.passage}
          value={passage}
          onChange={(e) => setPassage(e.target.value)}
        />
      </Field>
      <Field label="O que Deus falou" htmlFor="devotional-message">
        <Textarea
          id="devotional-message"
          rows={4}
          maxLength={SPIRITUAL_LIMITS.devotionalText}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      <Field label="Aplicação" htmlFor="devotional-application">
        <Textarea
          id="devotional-application"
          rows={3}
          maxLength={SPIRITUAL_LIMITS.devotionalText}
          value={application}
          onChange={(e) => setApplication(e.target.value)}
        />
      </Field>
      <FieldError error={error} />
      <Button type="submit" disabled={save.isPending}>
        Salvar devocional
      </Button>
    </form>
  );
}

function Devotionals() {
  const query = useDevotionals();
  const remove = useDeleteDevotional();
  const [date, setDate] = useState(todayKey);
  // Apagar o dia que está no formulário precisa limpá-lo.
  const [version, setVersion] = useState(0);

  return (
    <Loaded query={query}>
      {(list) => (
        <section aria-labelledby="devotional-title" className="space-y-3">
          <h2 id="devotional-title" className="text-lg font-semibold">
            Devocional
          </h2>
          <div className="surface space-y-3 p-4">
            <Field label="Dia" htmlFor="devotional-date">
              <Input
                id="devotional-date"
                type="date"
                className="w-44"
                min="2000-01-01"
                max={todayKey()}
                value={date}
                onChange={(e) => setDate(e.target.value || todayKey())}
              />
            </Field>
            <DevotionalForm
              key={`${date}:${version}`}
              date={date}
              saved={list.find((d) => d.date === date)}
            />
          </div>
          {list.length > 0 ? (
            <ul aria-label="Devocionais anteriores" className="surface divide-y px-4">
              {list.map((entry) => (
                <li key={entry.id} className="flex items-center gap-2 py-2 text-sm">
                  <button
                    type="button"
                    onClick={() => setDate(entry.date)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/60"
                  >
                    <span className="w-20 shrink-0 text-muted-foreground">{day(entry.date)}</span>
                    <span className="truncate">
                      {entry.passage || entry.message || entry.application}
                    </span>
                  </button>
                  <ConfirmDelete
                    label={`Apagar o devocional de ${day(entry.date)}`}
                    onConfirm={() =>
                      remove.mutate(entry.date, { onSuccess: () => setVersion((v) => v + 1) })
                    }
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      )}
    </Loaded>
  );
}

function VerseDialog({ verse, onClose }: { verse: SavedVerse | null; onClose: () => void }) {
  const [reference, setReference] = useState(verse?.reference ?? '');
  const [text, setText] = useState(verse?.text ?? '');
  const [note, setNote] = useState(verse?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveVerse();
  const remove = useDeleteVerse();

  function submit() {
    const parsed = savedVerseInputSchema.safeParse({ reference, text, note });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    save.mutate({ id: verse?.id, input: parsed.data }, { onSuccess: onClose });
  }

  return (
    <FormDialog
      title={verse ? 'Editar versículo' : 'Guardar versículo'}
      description="Digite o versículo da sua Bíblia."
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir o versículo"
      onDelete={verse ? () => remove.mutate(verse.id, { onSuccess: onClose }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Referência" htmlFor="verse-reference">
        <Input
          id="verse-reference"
          autoFocus={!verse}
          placeholder="João 3:16"
          maxLength={SPIRITUAL_LIMITS.reference}
          value={reference}
          onChange={(e) => {
            setReference(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Versículo" htmlFor="verse-text">
        <Textarea
          id="verse-text"
          rows={4}
          maxLength={SPIRITUAL_LIMITS.verseText}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Anotação (opcional)" htmlFor="verse-note">
        <Textarea
          id="verse-note"
          rows={2}
          maxLength={SPIRITUAL_LIMITS.note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

function Verses() {
  const query = useVerses();
  // `undefined`: fechado. `id: null`: criando.
  const [form, setForm] = useState<{ id: string | null }>();

  return (
    <Loaded query={query}>
      {(verses) => (
        <section aria-labelledby="verses-title" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="verses-title" className="text-lg font-semibold">
              Versículos guardados
            </h2>
            <Button onClick={() => setForm({ id: null })}>
              <Plus aria-hidden /> Guardar versículo
            </Button>
          </div>
          {verses.length === 0 ? <Empty>Nenhum versículo guardado.</Empty> : null}
          <ul className="space-y-2">
            {verses.map((verse) => (
              <li key={verse.id} className="surface space-y-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="min-w-0 break-words font-medium">{verse.reference}</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar ${verse.reference}`}
                    onClick={() => setForm({ id: verse.id })}
                  >
                    <Pencil aria-hidden />
                  </Button>
                </div>
                <blockquote className="whitespace-pre-wrap break-words">{verse.text}</blockquote>
                {verse.note ? (
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                    {verse.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          {form ? (
            <VerseDialog
              verse={verses.find((v) => v.id === form.id) ?? null}
              onClose={() => setForm(undefined)}
            />
          ) : null}
        </section>
      )}
    </Loaded>
  );
}

export function WordTab() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Devotionals />
      <Verses />
    </div>
  );
}
