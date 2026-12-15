import {
  devSkillInputSchema,
  SKILL_AREA_LABELS,
  SKILL_STATUS_LABELS,
  SKILL_STATUSES,
  type SkillArea,
  type SkillStatus,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteSkill, useSaveSkill } from './api';
import { AREA_COLORS } from './catalog';
import type { SkillNode } from './summary';

/** Criar ou editar uma habilidade própria. `skill: null` cria na área dada. */
export function SkillDialog({
  area,
  skill,
  onClose,
}: {
  area: SkillArea;
  skill: SkillNode | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(skill?.name ?? '');
  const [status, setStatus] = useState<SkillStatus>(skill?.status ?? 'studying');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveSkill();
  const remove = useDeleteSkill();
  const fail = (e: unknown) => toast.error(errorMessage(e));
  const id = skill?.record?.id;

  function submit() {
    const parsed = devSkillInputSchema.safeParse({
      catalogKey: skill?.catalogKey ?? null,
      area,
      name,
      status,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success('Habilidade salva.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title={skill ? 'Editar habilidade' : 'Nova habilidade'}
      description={`Na área ${SKILL_AREA_LABELS[area]}.`}
      color={AREA_COLORS[area]}
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir a habilidade"
      onDelete={id ? () => remove.mutate(id, { onSuccess: onClose, onError: fail }) : undefined}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Nome" htmlFor="skill-name">
        <Input
          id="skill-name"
          maxLength={80}
          placeholder="Ex.: GraphQL"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Situação" htmlFor="skill-status">
        <NativeSelect
          id="skill-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as SkillStatus)}
        >
          {SKILL_STATUSES.map((value) => (
            <option key={value} value={value}>
              {SKILL_STATUS_LABELS[value]}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  );
}
