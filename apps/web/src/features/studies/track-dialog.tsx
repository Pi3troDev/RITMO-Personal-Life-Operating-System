import {
  studyTrackInputSchema,
  type PaletteColor,
  type StudyTrack,
  type StudyTrackStatus,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { ColorPicker } from '@/components/shared/color-picker';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useGoals } from '@/features/goals/api';
import { errorMessage } from '@/lib/http';
import { useDeleteTrack, useSaveTrack } from './api';
import { Field, FormDialog, NativeSelect } from './form-dialog';
import { TRACK_STATUS_LABELS } from './summary';

const hoursText = (minutes: number | null | undefined) =>
  minutes ? String(Math.round((minutes / 60) * 100) / 100).replace('.', ',') : '';

/** Cria (sem `track`) ou edita uma trilha. A meta é digitada em horas e guardada em minutos. */
export function TrackDialog({ track, onClose }: { track: StudyTrack | null; onClose: () => void }) {
  const [name, setName] = useState(track?.name ?? '');
  const [description, setDescription] = useState(track?.description ?? '');
  const [color, setColor] = useState<PaletteColor>(track?.color ?? 'sky');
  const [hours, setHours] = useState(hoursText(track?.weeklyTargetMinutes));
  const [goalId, setGoalId] = useState(track?.goalId ?? '');
  const [status, setStatus] = useState<StudyTrackStatus>(track?.status ?? 'active');
  const [error, setError] = useState<string | null>(null);
  const { data: goals } = useGoals();
  const save = useSaveTrack();
  const remove = useDeleteTrack();
  const fail = (e: unknown) => toast.error(errorMessage(e));
  const choices = (goals ?? []).filter((g) => g.status === 'active' || g.id === track?.goalId);

  function submit() {
    const weekly = hours.trim() ? Math.round(Number(hours.trim().replace(',', '.')) * 60) : null;
    if (weekly !== null && !(weekly > 0)) {
      setError('Informe a meta em horas, como 3 ou 2,5.');
      return;
    }
    const parsed = studyTrackInputSchema.safeParse({
      name,
      description: description.trim() || null,
      color,
      goalId: goalId || null,
      weeklyTargetMinutes: weekly,
      status,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: track?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(track ? 'Trilha salva.' : 'Trilha criada.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={track ? 'Editar trilha' : 'Nova trilha'}
      description="Um assunto grande, como Java, Inglês ou AWS."
      color={color}
      submitLabel={track ? 'Salvar' : 'Criar trilha'}
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir a trilha e os tópicos"
      onDelete={
        track ? () => remove.mutate(track.id, { onSuccess: onClose, onError: fail }) : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Nome" htmlFor="track-name">
        <Input
          id="track-name"
          autoFocus={!track}
          maxLength={120}
          placeholder="Java"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Para que estudar isto? (opcional)" htmlFor="track-description">
        <Textarea
          id="track-description"
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <div>
        <p className="mb-2 text-sm font-medium">Cor</p>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      <Field label="Meta por semana, em horas (opcional)" htmlFor="track-hours">
        <Input
          id="track-hours"
          inputMode="decimal"
          className="w-32"
          placeholder="3"
          value={hours}
          onChange={(e) => {
            setHours(e.target.value);
            setError(null);
          }}
        />
      </Field>
      {choices.length > 0 ? (
        <Field label="Objetivo ligado (opcional)" htmlFor="track-goal">
          <NativeSelect id="track-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">Nenhum</option>
            {choices.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}
      {track ? (
        <Field label="Situação" htmlFor="track-status">
          <NativeSelect
            id="track-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StudyTrackStatus)}
          >
            {Object.entries(TRACK_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      ) : null}
    </FormDialog>
  );
}
