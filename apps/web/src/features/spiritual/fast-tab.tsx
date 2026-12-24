import { fastInputSchema, SPIRITUAL_LIMITS, type Fast } from '@ritmo/shared';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog } from '@/features/studies/form-dialog';
import { formatTime, toDateKey } from '@/lib/dates';
import { useNow } from '@/lib/use-now';
import { useDeleteFast, useEndFast, useFasts, useSaveFast } from './api';
import { Empty, Loaded } from './common';
import { day, elapsed, toLocalInput } from './duration';

/** Sugestões de tipo; a pessoa pode escrever o que quiser. */
const TYPES = ['Parcial', 'De uma refeição', 'De alimentos específicos', 'De redes sociais'];

const when = (instant: string) => {
  const date = new Date(instant);
  return `${day(toDateKey(date))}, ${formatTime(date)}`;
};

/** O campo guarda só minutos: sem mudança, mantém o instante exato que veio da API. */
function fromInput(value: string, saved: string | null | undefined) {
  if (!value) return undefined;
  return saved && toLocalInput(saved) === value ? saved : new Date(value).toISOString();
}

function FastDialog({ fast, onClose }: { fast: Fast | null; onClose: () => void }) {
  const [type, setType] = useState(fast?.type ?? '');
  const [start, setStart] = useState(fast ? toLocalInput(fast.startedAt) : '');
  const [end, setEnd] = useState(fast?.endedAt ? toLocalInput(fast.endedAt) : '');
  const [purpose, setPurpose] = useState(fast?.purpose ?? '');
  const [notes, setNotes] = useState(fast?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveFast();
  const remove = useDeleteFast();

  function submit() {
    const parsed = fastInputSchema.safeParse({
      type,
      startedAt: fromInput(start, fast?.startedAt),
      endedAt: fromInput(end, fast?.endedAt) ?? null,
      purpose,
      notes,
    });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    save.mutate({ id: fast?.id, input: parsed.data }, { onSuccess: onClose });
  }

  return (
    <FormDialog
      title={fast ? 'Editar jejum' : 'Registrar jejum'}
      description="Um registro seu, do jeito que você viveu."
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir o registro"
      onDelete={fast ? () => remove.mutate(fast.id, { onSuccess: onClose }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Tipo" htmlFor="fast-type">
        <Input
          id="fast-type"
          list="fast-types"
          maxLength={SPIRITUAL_LIMITS.fastType}
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setError(null);
          }}
        />
        <datalist id="fast-types">
          {TYPES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={fast ? 'Início' : 'Início (vazio: agora)'} htmlFor="fast-start">
          <Input
            id="fast-start"
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label="Fim (vazio: em andamento)" htmlFor="fast-end">
          <Input
            id="fast-end"
            type="datetime-local"
            value={end}
            onChange={(e) => {
              setEnd(e.target.value);
              setError(null);
            }}
          />
        </Field>
      </div>
      <Field label="Propósito (opcional)" htmlFor="fast-purpose">
        <Textarea
          id="fast-purpose"
          rows={2}
          maxLength={SPIRITUAL_LIMITS.purpose}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        />
      </Field>
      <Field label="Anotações (opcional)" htmlFor="fast-notes">
        <Textarea
          id="fast-notes"
          rows={3}
          maxLength={SPIRITUAL_LIMITS.note}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

export function FastTab() {
  const query = useFasts();
  const end = useEndFast();
  const now = useNow();
  // `undefined`: fechado. `id: null`: criando.
  const [form, setForm] = useState<{ id: string | null }>();

  return (
    <Loaded query={query}>
      {(fasts) => {
        const ongoing = fasts.find((f) => !f.endedAt);
        const past = fasts.flatMap((f) => (f.endedAt ? [{ ...f, endedAt: f.endedAt }] : []));
        return (
          <div className="max-w-3xl space-y-6">
            {ongoing ? (
              <section aria-label="Jejum em andamento" className="surface space-y-3 p-5">
                <p className="text-sm text-muted-foreground">{ongoing.type}, em andamento há</p>
                <p className="text-3xl font-semibold tabular">{elapsed(ongoing.startedAt, now)}</p>
                <p className="text-sm text-muted-foreground">Desde {when(ongoing.startedAt)}</p>
                {ongoing.purpose ? (
                  <p className="whitespace-pre-wrap break-words text-sm">{ongoing.purpose}</p>
                ) : null}
                <div className="flex gap-2">
                  <Button disabled={end.isPending} onClick={() => end.mutate(ongoing.id)}>
                    Encerrar agora
                  </Button>
                  <Button variant="outline" onClick={() => setForm({ id: ongoing.id })}>
                    Editar
                  </Button>
                </div>
              </section>
            ) : null}

            <section aria-labelledby="fast-history" className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 id="fast-history" className="text-lg font-semibold">
                  Histórico
                </h2>
                <Button onClick={() => setForm({ id: null })}>
                  <Plus aria-hidden /> Registrar jejum
                </Button>
              </div>
              {past.length === 0 ? (
                <Empty>Nenhum jejum encerrado.</Empty>
              ) : (
                <ul className="surface divide-y px-4">
                  {past.map((fast) => (
                    <li key={fast.id} className="flex items-start gap-3 py-3 text-sm">
                      <div className="min-w-0 flex-1 break-words">
                        <p className="font-medium">{fast.type}</p>
                        <p className="text-muted-foreground">
                          {when(fast.startedAt)} até {when(fast.endedAt)}
                        </p>
                        {fast.purpose ? <p>{fast.purpose}</p> : null}
                        {fast.notes ? (
                          <p className="whitespace-pre-wrap text-muted-foreground">{fast.notes}</p>
                        ) : null}
                      </div>
                      <span className="tabular">{elapsed(fast.startedAt, fast.endedAt)}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar o jejum de ${when(fast.startedAt)}`}
                        onClick={() => setForm({ id: fast.id })}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {form ? (
              <FastDialog
                fast={fasts.find((f) => f.id === form.id) ?? null}
                onClose={() => setForm(undefined)}
              />
            ) : null}
          </div>
        );
      }}
    </Loaded>
  );
}
