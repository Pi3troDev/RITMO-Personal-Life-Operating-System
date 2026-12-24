import { journalEntryInputSchema, SPIRITUAL_LIMITS, type JournalEntry } from '@ritmo/shared';
import { Pencil } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog } from '@/features/studies/form-dialog';
import { useDeleteEntry, useJournal, useSaveEntry } from './api';
import { Empty, FieldError, Loaded } from './common';
import { day } from './duration';

function EntryDialog({ entry, onClose }: { entry: JournalEntry; onClose: () => void }) {
  const [text, setText] = useState(entry.text);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveEntry();
  const remove = useDeleteEntry();

  function submit() {
    const parsed = journalEntryInputSchema.safeParse({ text });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    save.mutate({ id: entry.id, input: parsed.data }, { onSuccess: onClose });
  }

  return (
    <FormDialog
      title="Editar anotação"
      description={day(entry.date)}
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir a anotação"
      onDelete={() => remove.mutate(entry.id, { onSuccess: onClose })}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Anotação" htmlFor="entry-text">
        <Textarea
          id="entry-text"
          rows={5}
          maxLength={SPIRITUAL_LIMITS.journalText}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function GratitudeTab() {
  const query = useJournal();
  const save = useSaveEntry();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<JournalEntry>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = journalEntryInputSchema.safeParse({ text });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    save.mutate(
      { input: parsed.data },
      {
        onSuccess: () => {
          setText('');
          setError(null);
        },
      },
    );
  }

  return (
    <div className="max-w-3xl space-y-4">
      <form onSubmit={submit} noValidate className="surface space-y-3 p-4">
        <Field label="Pelo que você é grato hoje?" htmlFor="gratitude-text">
          <Textarea
            id="gratitude-text"
            rows={3}
            maxLength={SPIRITUAL_LIMITS.journalText}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <FieldError error={error} />
        <Button type="submit" disabled={save.isPending}>
          Anotar
        </Button>
      </form>
      <Loaded query={query}>
        {(entries) =>
          entries.length === 0 ? (
            <Empty>Nenhuma anotação ainda.</Empty>
          ) : (
            <ul className="surface divide-y px-4">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 py-3 text-sm">
                  <span className="w-20 shrink-0 text-muted-foreground">{day(entry.date)}</span>
                  <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{entry.text}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar a anotação de ${day(entry.date)}`}
                    onClick={() => setEditing(entry)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
      {editing ? <EntryDialog entry={editing} onClose={() => setEditing(undefined)} /> : null}
    </div>
  );
}
