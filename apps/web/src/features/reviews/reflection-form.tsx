import { REVIEW_LIMITS, saveReviewInputSchema, type ReviewOverview } from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/http';
import { useDeleteReview, useSaveReview } from './api';

const QUESTIONS = [
  { key: 'wentWell', label: 'O que foi bem?' },
  { key: 'improve', label: 'O que melhorar?' },
  { key: 'nextFocus', label: 'Foco do próximo período' },
] as const;

export type Reflection = Record<(typeof QUESTIONS)[number]['key'], string>;

/** O que ainda não foi salvo, por período. Fica só na memória: é um texto pessoal. */
export type Drafts = Map<string, Reflection>;

export function ReflectionForm({ overview, drafts }: { overview: ReviewOverview; drafts: Drafts }) {
  const { type, periodStart, review } = overview;
  const draftKey = `${type}:${periodStart}`;
  const [text, setText] = useState<Reflection>(
    () =>
      drafts.get(draftKey) ?? {
        wentWell: review?.wentWell ?? '',
        improve: review?.improve ?? '',
        nextFocus: review?.nextFocus ?? '',
      },
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const save = useSaveReview(type);
  const remove = useDeleteReview();
  const completed = review?.completedAt ?? null;

  function change(key: keyof Reflection, value: string) {
    const next = { ...text, [key]: value };
    drafts.set(draftKey, next);
    setText(next);
  }

  function submit(complete: boolean) {
    const parsed = saveReviewInputSchema.safeParse({ ...text, complete });
    if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message ?? 'Dados inválidos');
    save.mutate(
      { periodStart, input: parsed.data },
      {
        onSuccess: () => {
          drafts.delete(draftKey);
          toast.success(complete && !completed ? 'Revisão concluída' : 'Reflexão salva');
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  function erase(id: string) {
    remove.mutate(id, {
      onSuccess: () => {
        drafts.delete(draftKey);
        setText({ wentWell: '', improve: '', nextFocus: '' });
        setConfirmingDelete(false);
        toast.success('Revisão apagada');
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  }

  return (
    <form
      aria-labelledby="reflection-title"
      className="surface space-y-4 p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit(completed !== null);
      }}
    >
      <div>
        <h2 id="reflection-title" className="text-sm font-semibold">
          Sua reflexão
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {completed
            ? `Concluída em ${new Date(completed).toLocaleDateString('pt-BR')}. Os números ficaram como estavam nesse dia.`
            : 'Ao concluir, os números deste período são guardados como estão.'}
        </p>
      </div>
      {QUESTIONS.map(({ key, label }) => (
        <div key={key} className="space-y-1.5">
          <Label htmlFor={`review-${key}`}>{label}</Label>
          <Textarea
            id={`review-${key}`}
            rows={3}
            maxLength={REVIEW_LIMITS.text}
            value={text[key]}
            onChange={(event) => change(key, event.target.value)}
          />
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        {completed ? (
          <>
            <Button type="submit" disabled={save.isPending}>
              Salvar
            </Button>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submit(false)}>
              Reabrir
            </Button>
          </>
        ) : (
          <>
            <Button type="button" disabled={save.isPending} onClick={() => submit(true)}>
              Concluir revisão
            </Button>
            <Button type="submit" variant="outline" disabled={save.isPending}>
              Salvar rascunho
            </Button>
          </>
        )}
        {review ? (
          confirmingDelete ? (
            <span className="ml-auto flex items-center gap-2">
              <Button type="button" variant="destructive" disabled={remove.isPending} onClick={() => erase(review.id)}>
                Apagar de vez
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
                Cancelar
              </Button>
            </span>
          ) : (
            <Button type="button" variant="ghost" className="ml-auto" onClick={() => setConfirmingDelete(true)}>
              Apagar revisão
            </Button>
          )
        ) : null}
      </div>
    </form>
  );
}
