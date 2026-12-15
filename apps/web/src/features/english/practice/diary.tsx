import type { EnglishEntry } from '@ritmo/shared';
import { NotebookPen, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { formatRelativeDay, fromDateKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { useDeleteEntry, useEntries, useSaveEntry } from '../api';
import { countWords, entryOfDay } from '../logic';
import { promptOfDay } from '../prompts';

const MAX_CHARS = 4000;

/**
 * A caixa de texto do diário. Escreve o texto de hoje (ou corrige o que já existe para o dia). O
 * pai troca a `key` quando muda o texto em edição, então o estado nasce limpo a cada troca.
 */
function Editor({
  entry,
  date,
  prompt,
  onDone,
}: {
  entry: EnglishEntry | undefined;
  date: string;
  prompt: string;
  onDone?: () => void;
}) {
  const [text, setText] = useState(entry?.text ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const save = useSaveEntry();
  const remove = useDeleteEntry();
  const words = countWords(text);

  function submit() {
    if (!text.trim()) {
      setError('Escreva alguma coisa antes de salvar.');
      return;
    }
    save.mutate(
      { id: entry?.id, input: { date: entry?.date ?? date, prompt: entry?.prompt ?? prompt, text } },
      {
        onSuccess: () => {
          toast.success(entry ? 'Texto salvo.' : 'Texto guardado no diário.');
          onDone?.();
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <div className="space-y-3">
      <label htmlFor="diary-text" className="sr-only">
        Seu texto em inglês
      </label>
      <Textarea
        id="diary-text"
        lang="en"
        rows={7}
        maxLength={MAX_CHARS}
        value={text}
        placeholder="Write here, in English. Don’t worry about mistakes."
        aria-describedby="diary-count"
        className="min-h-40"
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id="diary-count" aria-live="polite" className="text-xs text-muted-foreground tabular">
          {words} {words === 1 ? 'palavra' : 'palavras'} · {text.length}/{MAX_CHARS} caracteres
        </p>
        <div className="flex flex-wrap gap-2">
          {onDone ? (
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancelar
            </Button>
          ) : null}
          {entry ? (
            <Button
              type="button"
              variant={confirming ? 'destructive' : 'outline'}
              disabled={remove.isPending}
              onClick={() =>
                confirming
                  ? remove.mutate(entry.id, {
                      onSuccess: () => {
                        toast.success('Texto apagado.');
                        onDone?.();
                      },
                      onError: (e) => toast.error(errorMessage(e)),
                    })
                  : setConfirming(true)
              }
            >
              <Trash2 aria-hidden /> {confirming ? 'Apagar de vez?' : 'Apagar'}
            </Button>
          ) : null}
          <Button type="button" disabled={save.isPending} onClick={submit}>
            {save.isPending ? 'Salvando…' : entry ? 'Salvar alterações' : 'Guardar texto'}
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function History({
  entries,
  editingId,
  onEdit,
}: {
  entries: EnglishEntry[];
  editingId: string | undefined;
  onEdit: (entry: EnglishEntry) => void;
}) {
  return (
    <ul className="space-y-2">
      {entries.map((entry) => (
        <li key={entry.id} className="rounded-xl border bg-card/60 p-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground tabular">
                {formatRelativeDay(fromDateKey(entry.date))} · {entry.wordCount}{' '}
                {entry.wordCount === 1 ? 'palavra' : 'palavras'}
              </p>
              <p lang="en" className="text-sm font-medium">
                {entry.prompt}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={editingId === entry.id}
              aria-label={`Editar o texto de ${entry.date}`}
              onClick={() => onEdit(entry)}
            >
              <Pencil aria-hidden />
            </Button>
          </div>
          <p lang="en" className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">
            {entry.text}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** O assunto e a caixa de texto: o texto de hoje, ou o que está sendo corrigido do histórico. */
function Writer({
  todays,
  editing,
  today,
  prompt,
  onDone,
}: {
  todays: EnglishEntry | undefined;
  editing: EnglishEntry | undefined;
  today: string;
  prompt: string;
  onDone: () => void;
}) {
  const target = editing ?? todays;
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-[color-mix(in_oklab,var(--amber)_45%,var(--border))] bg-[color-mix(in_oklab,var(--amber)_9%,transparent)] p-3">
        <p className="eyebrow">
          {editing
            ? `Editando o texto de ${formatRelativeDay(fromDateKey(editing.date))}`
            : 'Assunto de hoje'}
        </p>
        <p lang="en" className="mt-0.5 text-lg font-semibold leading-snug">
          {target?.prompt || prompt}
        </p>
      </div>
      <Editor
        key={target?.id ?? 'novo'}
        entry={target}
        date={today}
        prompt={prompt}
        onDone={editing ? onDone : undefined}
      />
    </div>
  );
}

/** O diário de escrita: um assunto por dia, uma caixa de texto e o histórico do que já escreveu. */
export function Diary({ today }: { today: string }) {
  const entries = useEntries();
  const [editing, setEditing] = useState<EnglishEntry>();
  const prompt = promptOfDay(today);

  return (
    <section aria-labelledby="diary-title" className="surface space-y-4 p-4 sm:p-5">
      <div>
        <h2 id="diary-title" className="flex items-center gap-2 text-sm font-semibold">
          <NotebookPen className="size-4 text-[var(--amber)]" aria-hidden /> Diário de escrita
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Um assunto novo por dia. Escreva em inglês, do seu jeito; o que conta é praticar.
        </p>
      </div>

      {entries.isPending ? (
        <RowsSkeleton rows={3} />
      ) : entries.isError ? (
        <ErrorState error={entries.error} onRetry={() => void entries.refetch()} />
      ) : (
        <>
          <Writer
            todays={entryOfDay(entries.data, today)}
            editing={editing}
            today={today}
            prompt={prompt}
            onDone={() => setEditing(undefined)}
          />

          <div>
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">Seus textos</h3>
            {entries.data.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="Seu diário está vazio"
                description="Responda ao assunto de hoje com duas ou três frases. Amanhã vem outro."
                className="py-8"
              />
            ) : (
              <History entries={entries.data} editingId={editing?.id} onEdit={setEditing} />
            )}
          </div>
        </>
      )}
    </section>
  );
}
