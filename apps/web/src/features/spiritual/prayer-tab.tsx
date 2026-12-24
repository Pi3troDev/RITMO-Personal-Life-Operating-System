import {
  prayerLogInputSchema,
  prayerRequestInputSchema,
  SPIRITUAL_LIMITS,
  type PrayerRequest,
  type PrayerStatus,
} from '@ritmo/shared';
import { Pencil, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import {
  useAddPrayerLog,
  useDeletePrayer,
  useDeletePrayerLog,
  usePrayerLogs,
  usePrayers,
  useSavePrayer,
} from './api';
import { ConfirmDelete, Empty, FieldError, Loaded } from './common';
import { day } from './duration';

const STATUS: Record<PrayerStatus, { one: string; many: string }> = {
  active: { one: 'Ativo', many: 'Ativos' },
  answered: { one: 'Respondido', many: 'Respondidos' },
  archived: { one: 'Arquivado', many: 'Arquivados' },
};
const STATUSES = Object.keys(STATUS) as PrayerStatus[];

function PrayerDialog({ prayer, onClose }: { prayer: PrayerRequest | null; onClose: () => void }) {
  const [title, setTitle] = useState(prayer?.title ?? '');
  const [details, setDetails] = useState(prayer?.details ?? '');
  const [status, setStatus] = useState<PrayerStatus>(prayer?.status ?? 'active');
  const [testimony, setTestimony] = useState(prayer?.testimony ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSavePrayer();
  const remove = useDeletePrayer();

  function submit() {
    const parsed = prayerRequestInputSchema.safeParse({ title, details, status, testimony });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    save.mutate({ id: prayer?.id, input: parsed.data }, { onSuccess: onClose });
  }

  return (
    <FormDialog
      title={prayer ? 'Editar pedido' : 'Novo pedido'}
      description="Só você vê os seus pedidos."
      submitLabel="Salvar"
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir o pedido"
      onDelete={prayer ? () => remove.mutate(prayer.id, { onSuccess: onClose }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Pedido" htmlFor="prayer-title">
        <Input
          id="prayer-title"
          autoFocus={!prayer}
          maxLength={SPIRITUAL_LIMITS.prayerTitle}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Detalhes (opcional)" htmlFor="prayer-details">
        <Textarea
          id="prayer-details"
          rows={3}
          maxLength={SPIRITUAL_LIMITS.prayerText}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>
      {prayer ? (
        <Field label="Situação" htmlFor="prayer-status">
          <NativeSelect
            id="prayer-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PrayerStatus)}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS[value].one}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}
      {status === 'answered' ? (
        <Field label="Testemunho (opcional)" htmlFor="prayer-testimony">
          <Textarea
            id="prayer-testimony"
            rows={4}
            maxLength={SPIRITUAL_LIMITS.prayerText}
            value={testimony}
            onChange={(e) => setTestimony(e.target.value)}
          />
        </Field>
      ) : null}
    </FormDialog>
  );
}

function Moments({ prayers }: { prayers: PrayerRequest[] }) {
  const logs = usePrayerLogs();
  const add = useAddPrayerLog();
  const remove = useDeletePrayerLog();
  const [note, setNote] = useState('');
  const [minutes, setMinutes] = useState('');
  const [requestId, setRequestId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const titles = new Map(prayers.map((p) => [p.id, p.title]));

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = prayerLogInputSchema.safeParse({
      note,
      minutes: minutes.trim() === '' ? null : Number(minutes),
      requestId: requestId || null,
    });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
    add.mutate(parsed.data, {
      onSuccess: () => {
        setNote('');
        setMinutes('');
        setRequestId('');
        setError(null);
      },
    });
  }

  return (
    <section aria-labelledby="moments-title" className="space-y-3">
      <h2 id="moments-title" className="text-lg font-semibold">
        Momentos de oração
      </h2>
      <form onSubmit={submit} noValidate className="surface space-y-3 p-4">
        <Field label="Anotação (opcional)" htmlFor="log-note">
          <Textarea
            id="log-note"
            rows={2}
            maxLength={SPIRITUAL_LIMITS.note}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
          <Field label="Minutos" htmlFor="log-minutes">
            <Input
              id="log-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </Field>
          <Field label="Pedido (opcional)" htmlFor="log-request">
            <NativeSelect
              id="log-request"
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
            >
              <option value="">Nenhum</option>
              {prayers
                .filter((p) => p.status === 'active')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </NativeSelect>
          </Field>
        </div>
        <FieldError error={error} />
        <Button type="submit" disabled={add.isPending}>
          Registrar oração
        </Button>
      </form>
      <Loaded query={logs}>
        {(list) =>
          list.length === 0 ? (
            <Empty>Nenhum momento registrado.</Empty>
          ) : (
            <ul aria-label="Momentos registrados" className="surface divide-y px-4">
              {list.map((log) => (
                <li key={log.id} className="flex items-start gap-3 py-3 text-sm">
                  <span className="w-20 shrink-0 text-muted-foreground">{day(log.date)}</span>
                  <div className="min-w-0 flex-1 break-words">
                    {log.requestId ? (
                      <p className="font-medium">{titles.get(log.requestId)}</p>
                    ) : null}
                    {log.note ? <p className="whitespace-pre-wrap">{log.note}</p> : null}
                    {log.minutes ? (
                      <p className="text-muted-foreground tabular">{log.minutes} min</p>
                    ) : null}
                  </div>
                  <ConfirmDelete
                    label={`Apagar o momento de ${day(log.date)}`}
                    onConfirm={() => remove.mutate(log.id)}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </section>
  );
}

export function PrayerTab() {
  const query = usePrayers();
  const pray = useAddPrayerLog();
  const [filter, setFilter] = useState<PrayerStatus>('active');
  // `undefined`: fechado. `id: null`: criando.
  const [form, setForm] = useState<{ id: string | null }>();

  return (
    <Loaded query={query}>
      {(prayers) => {
        const shown = prayers.filter((p) => p.status === filter);
        return (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section aria-labelledby="requests-title" className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 id="requests-title" className="text-lg font-semibold">
                  Pedidos
                </h2>
                <Button onClick={() => setForm({ id: null })}>
                  <Plus aria-hidden /> Novo pedido
                </Button>
              </div>
              <div role="group" aria-label="Filtrar pedidos" className="flex flex-wrap gap-2">
                {STATUSES.map((value) => (
                  <Button
                    key={value}
                    size="sm"
                    variant={filter === value ? 'secondary' : 'ghost'}
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {STATUS[value].many}{' '}
                    <span className="tabular text-muted-foreground">
                      {prayers.filter((p) => p.status === value).length}
                    </span>
                  </Button>
                ))}
              </div>
              {shown.length === 0 ? <Empty>Nenhum pedido aqui.</Empty> : null}
              <ul className="space-y-2">
                {shown.map((prayer) => (
                  <li key={prayer.id} className="surface space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words font-medium">{prayer.title}</h3>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar o pedido ${prayer.title}`}
                        onClick={() => setForm({ id: prayer.id })}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    </div>
                    {prayer.details ? (
                      <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {prayer.details}
                      </p>
                    ) : null}
                    {prayer.status === 'answered' ? (
                      <div className="border-l-2 border-primary pl-3 text-sm">
                        {prayer.answeredOn ? (
                          <p className="text-muted-foreground">
                            Respondido em {day(prayer.answeredOn)}
                          </p>
                        ) : null}
                        <p className="whitespace-pre-wrap break-words">{prayer.testimony}</p>
                      </div>
                    ) : null}
                    {prayer.status === 'active' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pray.isPending}
                        aria-label={`Orei por ${prayer.title}`}
                        onClick={() =>
                          pray.mutate(
                            { requestId: prayer.id, note: '' },
                            { onSuccess: () => toast.success('Oração registrada.') },
                          )
                        }
                      >
                        Orei por este pedido
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
            <Moments prayers={prayers} />
            {form ? (
              <PrayerDialog
                prayer={prayers.find((p) => p.id === form.id) ?? null}
                onClose={() => setForm(undefined)}
              />
            ) : null}
          </div>
        );
      }}
    </Loaded>
  );
}
