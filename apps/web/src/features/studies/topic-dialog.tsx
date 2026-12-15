import {
  studyTopicInputSchema,
  type PaletteColor,
  type StudyTopic,
  type StudyTopicStatus,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/http';
import { normalizeUrl } from '@/features/day/url';
import { useDeleteTopic, useSaveTopic } from './api';
import { DATE_MIN, Field, FormDialog, NativeSelect } from './form-dialog';
import { TOPIC_STATUS_LABELS } from './summary';

export function TopicDialog({
  topic,
  color,
  onClose,
}: {
  topic: StudyTopic;
  color?: PaletteColor;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(topic.title);
  const [status, setStatus] = useState(topic.status);
  const [plannedFor, setPlannedFor] = useState(topic.plannedFor ?? '');
  const [link, setLink] = useState(topic.link ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveTopic();
  const remove = useDeleteTopic();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  function submit() {
    const parsed = studyTopicInputSchema.safeParse({
      title,
      status,
      plannedFor: plannedFor || null,
      // "github.com" sem o "https://" é o que se costuma digitar.
      link: link.trim() ? normalizeUrl(link) : null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: topic.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success('Tópico salvo.');
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <FormDialog
      title="Editar tópico"
      description="O que estudar, quando e onde."
      color={color}
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir o tópico"
      onDelete={() => remove.mutate(topic.id, { onSuccess: onClose, onError: fail })}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Título" htmlFor="topic-title">
        <Input
          id="topic-title"
          maxLength={200}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Situação" htmlFor="topic-status">
          <NativeSelect
            id="topic-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StudyTopicStatus)}
          >
            {Object.entries(TOPIC_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Planejado para (opcional)" htmlFor="topic-date">
          <Input
            id="topic-date"
            type="date"
            min={DATE_MIN}
            value={plannedFor}
            onChange={(e) => setPlannedFor(e.target.value)}
          />
        </Field>
      </div>
      <Field label="Link (opcional)" htmlFor="topic-link">
        <Input
          id="topic-link"
          type="url"
          maxLength={500}
          placeholder="https://…"
          value={link}
          onChange={(e) => {
            setLink(e.target.value);
            setError(null);
          }}
        />
      </Field>
    </FormDialog>
  );
}
