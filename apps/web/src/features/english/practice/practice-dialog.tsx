import type { EnglishPractice, EnglishSkill } from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { DATE_MIN, Field, FormDialog } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { useDeletePractice, useSavePractice } from '../api';
import { checkPractice } from '../logic';
import { QuickMinutes, SkillPicker } from './practice-fields';

/** Corrige ou apaga um registro de prática. */
export function PracticeDialog({
  practice,
  onClose,
}: {
  practice: EnglishPractice;
  onClose: () => void;
}) {
  const today = todayKey();
  const [skill, setSkill] = useState<EnglishSkill | null>(practice.skill);
  const [minutes, setMinutes] = useState(String(practice.minutes));
  const [date, setDate] = useState(practice.date);
  const [note, setNote] = useState(practice.note);
  const [error, setError] = useState<string | null>(null);
  const save = useSavePractice();
  const remove = useDeletePractice();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  function submit() {
    const checked = checkPractice({ date, skill, minutes, note, today });
    if ('error' in checked) {
      setError(checked.error);
      return;
    }
    save.mutate(
      { id: practice.id, input: checked.input },
      {
        onSuccess: () => {
          toast.success('Prática salva.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title="Editar prática"
      description="Corrija a habilidade, o tempo ou o dia."
      color="pink"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir esta prática"
      onDelete={() => remove.mutate(practice.id, { onSuccess: onClose, onError: fail })}
      onClose={onClose}
      onSubmit={submit}
    >
      <SkillPicker
        idPrefix="practice-edit"
        value={skill}
        onChange={(value) => {
          setSkill(value);
          setError(null);
        }}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Minutos" htmlFor="practice-edit-minutes">
          <Input
            id="practice-edit-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={600}
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              setError(null);
            }}
          />
        </Field>
        <Field label="Dia" htmlFor="practice-edit-date">
          <Input
            id="practice-edit-date"
            type="date"
            min={DATE_MIN}
            max={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setError(null);
            }}
          />
        </Field>
      </div>
      <QuickMinutes value={minutes} onPick={setMinutes} />
      <Field label="Nota (opcional)" htmlFor="practice-edit-note">
        <Input
          id="practice-edit-note"
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
