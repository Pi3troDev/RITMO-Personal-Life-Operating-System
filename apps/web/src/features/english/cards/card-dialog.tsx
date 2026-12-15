import {
  CARD_KIND_LABELS,
  CARD_KINDS,
  englishCardInputSchema,
  type CardKind,
  type EnglishCard,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useDeleteCard, useSaveCard } from './api';
import { parseTags } from './logic';

/** `card: null` cria um cartão. */
export function CardDialog({ card, onClose }: { card: EnglishCard | null; onClose: () => void }) {
  const [kind, setKind] = useState<CardKind>(card?.kind ?? 'word');
  const [term, setTerm] = useState(card?.term ?? '');
  const [meaning, setMeaning] = useState(card?.meaning ?? '');
  const [example, setExample] = useState(card?.example ?? '');
  const [note, setNote] = useState(card?.note ?? '');
  const [tags, setTags] = useState(card?.tags.join(', ') ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveCard();
  const remove = useDeleteCard();

  const change = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setError(null);
  };

  function submit() {
    const parsed = englishCardInputSchema.safeParse({
      kind,
      term,
      meaning,
      example,
      note,
      tags: parseTags(tags),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: card?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(card ? 'Cartão salvo.' : 'Cartão adicionado.');
          onClose();
        },
        // Termo repetido (409) e limite chegam aqui com a mensagem do servidor.
        onError: (e) => setError(errorMessage(e)),
      },
    );
  }

  return (
    <FormDialog
      title={card ? 'Editar cartão' : 'Novo cartão'}
      description="O termo fica em inglês; o significado, no que for mais fácil para você lembrar."
      color="pink"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      deleteLabel="Excluir o cartão"
      onDelete={
        card
          ? () =>
              remove.mutate(card.id, {
                onSuccess: () => {
                  toast.success('Cartão excluído.');
                  onClose();
                },
                onError: (e) => setError(errorMessage(e)),
              })
          : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <Field label="Tipo" htmlFor="card-kind">
          <NativeSelect
            id="card-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as CardKind);
              setError(null);
            }}
          >
            {CARD_KINDS.map((k) => (
              <option key={k} value={k}>
                {CARD_KIND_LABELS[k]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Em inglês" htmlFor="card-term">
          <Input
            id="card-term"
            lang="en"
            maxLength={200}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="Ex.: look forward to"
            value={term}
            onChange={change(setTerm)}
          />
        </Field>
      </div>
      <Field label="Significado" htmlFor="card-meaning">
        <Textarea
          id="card-meaning"
          maxLength={500}
          placeholder="Ex.: esperar ansiosamente por algo"
          value={meaning}
          onChange={change(setMeaning)}
        />
      </Field>
      <Field label="Frase de exemplo (opcional)" htmlFor="card-example">
        <Textarea
          id="card-example"
          lang="en"
          maxLength={500}
          placeholder="Ex.: I look forward to hearing from you."
          value={example}
          onChange={change(setExample)}
        />
      </Field>
      <Field label="Nota (opcional)" htmlFor="card-note">
        <Textarea
          id="card-note"
          maxLength={500}
          placeholder="Ex.: depois de “to” vem verbo com -ing"
          value={note}
          onChange={change(setNote)}
        />
      </Field>
      <Field label="Etiquetas (opcional, separadas por vírgula)" htmlFor="card-tags">
        <Input
          id="card-tags"
          placeholder="Ex.: trabalho, git, reunião"
          value={tags}
          onChange={change(setTags)}
        />
      </Field>
    </FormDialog>
  );
}
