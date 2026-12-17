import { DREAM_IMAGE_TYPES, DREAM_LIMITS, dreamInputSchema, type Dream } from '@ritmo/shared';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { BlobImage } from '@/components/shared/blob-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useGoals } from '@/features/goals/api';
import { DATE_MIN, Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteDream, useSaveDream } from './api';
import { DreamPhoto } from './dream-photo';
import { photoFilter } from './summary';

/** A foto como ela vai aparecer no mural, já com o preto e branco do progresso atual. */
function Preview({
  dream,
  photo,
  progress,
}: {
  dream: Dream | null;
  photo: File | null | undefined;
  progress: number;
}) {
  const saved = photo === undefined && dream?.hasImage ? dream : null;
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-dashed bg-muted">
      {photo ? (
        <BlobImage
          blob={photo}
          alt="Prévia da foto escolhida"
          className="absolute inset-0 size-full object-cover transition-[filter]"
          style={{ filter: photoFilter(progress) }}
        />
      ) : saved ? (
        <DreamPhoto dream={{ ...saved, progress }} />
      ) : (
        <p className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
          <ImagePlus className="size-7" aria-hidden />
          Sem foto
        </p>
      )}
    </div>
  );
}

/** Cria (sem `dream`) ou edita um sonho. Montado só quando aberto, então começa sempre limpo. */
export function DreamDialog({
  dream,
  onClose,
  onAchieved,
}: {
  dream: Dream | null;
  onClose: () => void;
  /** O sonho passou a ser realizado neste salvamento. */
  onAchieved: (dream: Dream) => void;
}) {
  const [title, setTitle] = useState(dream?.title ?? '');
  const [why, setWhy] = useState(dream?.why ?? '');
  const [date, setDate] = useState(dream?.targetDate ?? '');
  const [goalId, setGoalId] = useState(dream?.goalId ?? '');
  const [manual, setManual] = useState(dream?.manualProgress ?? 0);
  const [achieved, setAchieved] = useState(Boolean(dream?.achievedAt));
  // Arquivo: troca. `null`: remove. `undefined`: mantém a foto atual.
  const [photo, setPhoto] = useState<File | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const { data: goals } = useGoals();
  const save = useSaveDream();
  const remove = useDeleteDream();

  const options = (goals ?? []).filter((g) => g.status !== 'archived' || g.id === goalId);
  const goal = options.find((g) => g.id === goalId);
  // O vínculo pode apontar para um objetivo que ainda está carregando: vale o número já salvo.
  const linkedProgress = goal?.progress ?? (dream?.goalId === goalId ? dream?.progress : 0) ?? 0;
  const progress = achieved ? 100 : goalId ? linkedProgress : manual;
  const hasPhoto = photo instanceof File || (photo === undefined && Boolean(dream?.hasImage));

  function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Permite escolher o mesmo arquivo de novo depois de removê-lo.
    event.target.value = '';
    if (!file) return;
    if (!(DREAM_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setError('Escolha uma foto em JPEG ou PNG.');
      return;
    }
    if (file.size > DREAM_LIMITS.imageBytes) {
      setError('A foto passa de 8 MB. Escolha uma menor.');
      return;
    }
    setError(null);
    setPhoto(file);
  }

  function submit() {
    const parsed = dreamInputSchema.safeParse({
      title,
      why,
      targetDate: date || null,
      goalId: goalId || null,
      manualProgress: manual,
      achieved,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: dream?.id, input: parsed.data, photo },
      {
        onSuccess: ({ dream: saved, photoError }) => {
          if (photoError) {
            toast.error(`O sonho foi salvo, mas a foto não: ${errorMessage(photoError)}`);
          } else {
            toast.success(dream ? 'Sonho salvo.' : 'Sonho no mural.');
          }
          onClose();
          if (achieved && !dream?.achievedAt) onAchieved(saved);
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <FormDialog
      title={dream ? 'Editar sonho' : 'Novo sonho'}
      description="Algo que você quer viver, com uma foto para lembrar o porquê."
      color="violet"
      submitLabel={dream ? 'Salvar' : 'Criar sonho'}
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir o sonho e a foto"
      onDelete={
        dream
          ? () =>
              remove.mutate(dream.id, {
                onSuccess: () => {
                  toast.success('Sonho excluído.');
                  onClose();
                },
                onError: (e) => toast.error(errorMessage(e)),
              })
          : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="space-y-2">
        <Preview dream={dream} photo={photo} progress={progress} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm font-medium hover:bg-muted max-lg:min-h-11 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <ImagePlus className="size-4" aria-hidden />
            {hasPhoto ? 'Trocar foto' : 'Escolher foto'}
            <input
              type="file"
              accept={DREAM_IMAGE_TYPES.join(',')}
              className="sr-only"
              onChange={pickPhoto}
            />
          </label>
          {hasPhoto ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPhoto(dream?.hasImage ? null : undefined)}
            >
              <Trash2 aria-hidden /> Remover foto
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          JPEG ou PNG de até 8 MB. Só você vê, e os dados de localização são apagados.
        </p>
      </div>

      <Field label="Nome do sonho" htmlFor="dream-title">
        <Input
          id="dream-title"
          autoFocus={!dream}
          value={title}
          maxLength={DREAM_LIMITS.title}
          placeholder="Ver a aurora boreal"
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Por que isso importa? (opcional)" htmlFor="dream-why">
        <Textarea
          id="dream-why"
          rows={3}
          maxLength={DREAM_LIMITS.why}
          value={why}
          onChange={(e) => setWhy(e.target.value)}
        />
      </Field>
      <Field label="Quando? (opcional)" htmlFor="dream-date">
        <Input
          id="dream-date"
          type="date"
          className="w-48"
          min={DATE_MIN}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>

      <Field label="Ligar a um objetivo (opcional)" htmlFor="dream-goal">
        <NativeSelect id="dream-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
          <option value="">Nenhum: eu informo o progresso</option>
          {goalId && !goal ? <option value={goalId}>Objetivo ligado</option> : null}
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </NativeSelect>
      </Field>

      {goalId ? (
        <p className="rounded-xl bg-muted p-3 text-sm">
          O progresso vem do objetivo{goal ? ` “${goal.name}”` : ''}:{' '}
          <strong className="tabular">{Math.round(linkedProgress)}%</strong>. Avance os marcos dele
          e a foto ganha cor.
        </p>
      ) : (
        <Field label={`Quanto já andou: ${manual}%`} htmlFor="dream-progress">
          <input
            id="dream-progress"
            type="range"
            min={0}
            max={100}
            step={5}
            value={manual}
            disabled={achieved}
            onChange={(e) => setManual(Number(e.target.value))}
            className="h-11 w-full accent-[var(--tone)] disabled:opacity-50"
          />
        </Field>
      )}

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={achieved}
          onChange={(e) => setAchieved(e.target.checked)}
          className="size-5 accent-[var(--tone)]"
        />
        Já realizei este sonho
      </label>
    </FormDialog>
  );
}
