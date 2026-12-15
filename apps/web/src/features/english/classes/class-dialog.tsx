import { englishClassInputSchema, type EnglishClass } from '@ritmo/shared';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DATE_MIN, Field, FormDialog } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useCreateCards, useDeleteClass, useSaveClass } from '../api';
import { parseNewWords } from '../logic';

/** O que já se sabe da aula antes de registrar (vem do evento da agenda). */
export interface ClassDraft {
  title: string;
  date: string;
  minutes: number;
  eventRef: string | null;
}

const WORDS_EXAMPLE = 'rely on - confiar em\ncheck-in - registro de entrada';

/** Registra o que foi aprendido numa aula (sem `registered`) ou corrige um registro. */
export function ClassDialog({
  registered,
  draft,
  onClose,
}: {
  registered: EnglishClass | null;
  draft?: ClassDraft;
  onClose: () => void;
}) {
  const start = registered ?? draft;
  const today = todayKey();
  const fromEvent = Boolean(start?.eventRef);
  const [title, setTitle] = useState(start?.title ?? '');
  const [date, setDate] = useState(start?.date ?? today);
  const [minutes, setMinutes] = useState(start?.minutes ? String(start.minutes) : '60');
  const [learned, setLearned] = useState(registered?.learned ?? '');
  const [mistakes, setMistakes] = useState(registered?.mistakes ?? '');
  const [nextSteps, setNextSteps] = useState(registered?.nextSteps ?? '');
  const [rating, setRating] = useState<number | null>(registered?.rating ?? null);
  const [words, setWords] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveClass();
  const remove = useDeleteClass();
  const createCards = useCreateCards();
  const fail = (e: unknown) => toast.error(errorMessage(e));
  const change = <T,>(set: (value: T) => void, value: T) => {
    set(value);
    setError(null);
  };

  async function submit() {
    const parsedWords = parseNewWords(words);
    if (parsedWords.invalidLines.length > 0) {
      const lines = parsedWords.invalidLines.join(', ');
      setError(
        `Escreva cada palavra assim: palavra - significado. Confira a ${parsedWords.invalidLines.length === 1 ? 'linha' : 'linhas'} ${lines} das palavras novas.`,
      );
      return;
    }
    const parsed = englishClassInputSchema.safeParse({
      date,
      title,
      minutes: minutes.trim() ? Number(minutes.replace(',', '.')) : undefined,
      eventRef: start?.eventRef ?? null,
      learned: learned.trim(),
      mistakes: mistakes.trim(),
      nextSteps: nextSteps.trim(),
      rating,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.path[0] === 'date' ? 'Informe a data.' : (issue?.message ?? 'Dados inválidos.'));
      return;
    }
    if (parsed.data.date > today) {
      setError('A data não pode estar no futuro.');
      return;
    }

    try {
      await save.mutateAsync({ id: registered?.id, input: parsed.data });
    } catch (e) {
      fail(e);
      return;
    }

    // A aula já está salva; as palavras são um extra e contam o que aconteceu com cada uma.
    if (parsedWords.words.length === 0) {
      toast.success(registered ? 'Aula salva.' : 'Aula registrada.');
    } else {
      const result = await createCards.mutateAsync(parsedWords.words).catch(() => null);
      const parts: string[] = [];
      if (result) {
        if (result.created > 0)
          parts.push(`${result.created} ${result.created === 1 ? 'cartão criado' : 'cartões criados'}`);
        if (result.duplicates > 0)
          parts.push(`${result.duplicates} já ${result.duplicates === 1 ? 'existia' : 'existiam'}`);
      }
      if (!result || result.failed > 0) {
        toast.warning(
          `Aula ${registered ? 'salva' : 'registrada'}, mas nem todos os cartões foram criados. Crie-os pelo Vocabulário.`,
        );
      } else {
        toast.success(`${registered ? 'Aula salva' : 'Aula registrada'}. ${parts.join(', ')}.`);
      }
    }
    onClose();
  }

  return (
    <FormDialog
      title={registered ? 'Editar aula' : 'Registrar aula'}
      description="O que você aprendeu, o que errou e o que fazer a seguir."
      color="amber"
      submitLabel={registered ? 'Salvar' : 'Registrar'}
      busy={save.isPending || createCards.isPending}
      error={error}
      deleteLabel="Excluir este registro"
      onDelete={
        registered
          ? () => remove.mutate(registered.id, { onSuccess: onClose, onError: fail })
          : undefined
      }
      onClose={onClose}
      onSubmit={() => void submit()}
    >
      <Field label="Aula" htmlFor="class-title">
        <Input
          id="class-title"
          autoFocus={!registered}
          maxLength={160}
          placeholder="Conversação em inglês"
          value={title}
          onChange={(e) => change(setTitle, e.target.value)}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Dia" htmlFor="class-date">
          <Input
            id="class-date"
            type="date"
            min={DATE_MIN}
            max={today}
            value={date}
            // O dia de uma aula do calendário não muda: ele identifica o registro.
            disabled={fromEvent}
            onChange={(e) => change(setDate, e.target.value)}
          />
        </Field>
        <Field label="Minutos" htmlFor="class-minutes">
          <Input
            id="class-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={300}
            value={minutes}
            onChange={(e) => change(setMinutes, e.target.value)}
          />
        </Field>
      </div>

      <Field label="O que aprendi" htmlFor="class-learned">
        <Textarea
          id="class-learned"
          rows={3}
          maxLength={2000}
          placeholder="Assuntos, expressões, regras que ficaram claras…"
          value={learned}
          onChange={(e) => change(setLearned, e.target.value)}
        />
      </Field>
      <Field label="Erros para corrigir" htmlFor="class-mistakes">
        <Textarea
          id="class-mistakes"
          rows={2}
          maxLength={2000}
          placeholder="Frases em que a professora me corrigiu…"
          value={mistakes}
          onChange={(e) => change(setMistakes, e.target.value)}
        />
      </Field>
      <Field label="Próximos passos" htmlFor="class-next">
        <Textarea
          id="class-next"
          rows={2}
          maxLength={1000}
          placeholder="O que praticar até a próxima aula…"
          value={nextSteps}
          onChange={(e) => change(setNextSteps, e.target.value)}
        />
      </Field>

      <div className="space-y-1.5">
        <p id="class-rating-label" className="text-sm font-medium">
          Como foi a aula? <span className="font-normal text-muted-foreground">(opcional)</span>
        </p>
        <div role="group" aria-labelledby="class-rating-label" className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((value) => {
            const on = rating !== null && value <= rating;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={rating === value}
                aria-label={`Nota ${value} de 5`}
                onClick={() => change(setRating, rating === value ? null : value)}
                className="flex size-11 items-center justify-center rounded-lg border hover:border-[var(--tone)]"
              >
                <Star
                  aria-hidden
                  className={cn('size-5', on ? 'fill-[var(--tone)] text-[var(--tone)]' : 'text-muted-foreground')}
                />
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Palavras novas (opcional)" htmlFor="class-words">
        <Textarea
          id="class-words"
          rows={3}
          lang="en"
          placeholder={WORDS_EXAMPLE}
          aria-describedby="class-words-help"
          value={words}
          onChange={(e) => change(setWords, e.target.value)}
        />
        <p id="class-words-help" className="text-xs text-muted-foreground">
          Uma por linha, no formato <span className="font-mono">palavra - significado</span>. Cada
          linha vira um cartão de vocabulário para revisar.
        </p>
      </Field>
    </FormDialog>
  );
}
