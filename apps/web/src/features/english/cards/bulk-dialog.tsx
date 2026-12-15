import { CARD_KIND_LABELS, CARD_KINDS, CARD_LIMITS, type CardKind } from '@ritmo/shared';
import { Ban, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { errorMessage } from '@/lib/http';
import { useAddCards } from './api';
import { bulkInputs, guessKind, parseBulk, type BulkLine } from './logic';

const EXAMPLE = 'deploy - colocar no ar\nlook forward to - esperar ansiosamente\nbreak down - quebrar, falhar';

/**
 * "Adicionar vários": cola uma lista `palavra - significado`, confere a prévia e salva só o que é
 * novo. Duas etapas no mesmo formulário: colar e conferir.
 */
export function BulkDialog({
  existingTerms,
  onClose,
}: {
  existingTerms: string[];
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<CardKind | 'auto'>('auto');
  const [lines, setLines] = useState<BulkLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const add = useAddCards();

  const accepted = lines?.filter((l) => l.status === 'ok') ?? [];
  const ignored = (lines?.length ?? 0) - accepted.length;

  function submit() {
    if (!lines) {
      const parsed = parseBulk(text, existingTerms, CARD_LIMITS.cards - existingTerms.length);
      if (parsed.length === 0) {
        setError('Cole pelo menos uma linha no formato palavra - significado.');
        return;
      }
      setLines(parsed);
      setError(null);
      return;
    }
    if (accepted.length === 0) {
      setError('Não há cartões novos para adicionar.');
      return;
    }
    add.mutate(bulkInputs(lines, kind), {
      onSuccess: ({ added, failed }) => {
        if (failed.length === 0) toast.success(`${added} cartões adicionados.`);
        else
          toast.warning(
            `${added} adicionados; ${failed.length} não entraram (${failed[0]!.term}: ${failed[0]!.message})`,
          );
        onClose();
      },
      onError: (e) => setError(errorMessage(e)),
    });
  }

  return (
    <FormDialog
      title="Adicionar vários"
      description={
        lines
          ? 'Confira antes de salvar. As linhas ignoradas não entram.'
          : 'Cole uma lista com uma palavra por linha, no formato palavra - significado.'
      }
      color="pink"
      submitLabel={lines ? `Adicionar ${accepted.length} ${accepted.length === 1 ? 'cartão' : 'cartões'}` : 'Ver prévia'}
      busy={add.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      {lines ? (
        <>
          <p className="text-sm" aria-live="polite">
            <strong>{accepted.length}</strong> {accepted.length === 1 ? 'novo' : 'novos'}
            {ignored > 0 ? (
              <>
                {' '}
                · <strong>{ignored}</strong> {ignored === 1 ? 'ignorada' : 'ignoradas'}
              </>
            ) : null}
          </p>
          <ul
            aria-label="Prévia dos cartões"
            className="max-h-72 space-y-1.5 overflow-y-auto rounded-lg border p-2"
          >
            {lines.map((l) => (
              <li
                key={l.line}
                className="flex items-start gap-2 rounded-md px-2 py-1.5 text-sm odd:bg-muted/40"
              >
                {l.status === 'ok' ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-[var(--primary)]" aria-hidden />
                ) : l.status === 'duplicate' ? (
                  <Copy className="mt-0.5 size-4 shrink-0 text-[var(--amber)]" aria-hidden />
                ) : (
                  <Ban className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                )}
                <span className="min-w-0 flex-1 break-words">
                  <span className="sr-only">{l.status === 'ok' ? 'Entra: ' : 'Ignorada: '}</span>
                  <span lang="en" className="font-medium">
                    {l.term || '(vazio)'}
                  </span>
                  {l.meaning ? <span className="text-muted-foreground"> — {l.meaning}</span> : null}
                  {l.status === 'ok' ? (
                    <span className="block text-2xs text-muted-foreground">
                      {CARD_KIND_LABELS[kind === 'auto' ? guessKind(l.term) : kind]}
                    </span>
                  ) : (
                    <span className="block text-2xs text-muted-foreground">
                      Linha {l.line}: {l.reason}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setLines(null);
              setError(null);
            }}
          >
            Voltar e editar a lista
          </Button>
        </>
      ) : (
        <>
          <Field label="Lista de palavras" htmlFor="bulk-text">
            <Textarea
              id="bulk-text"
              lang="en"
              rows={8}
              spellCheck={false}
              className="max-h-72 font-mono text-sm"
              placeholder={EXAMPLE}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }}
            />
          </Field>
          <Field label="Tipo dos cartões" htmlFor="bulk-kind">
            <NativeSelect
              id="bulk-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as CardKind | 'auto')}
            >
              <option value="auto">Automático (palavra se for uma só; senão, expressão)</option>
              {CARD_KINDS.map((k) => (
                <option key={k} value={k}>
                  {CARD_KIND_LABELS[k]}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </>
      )}
    </FormDialog>
  );
}
