import {
  BOOK_COVER_TYPES,
  bookInputSchema,
  READING_LIMITS,
  type Book,
  type BookStatus,
} from '@ritmo/shared';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { BlobImage } from '@/components/shared/blob-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { useDeleteBook, useSaveBook } from './api';
import { BookCover, CoverFrame, DrawnCover } from './book-cover';
import { CATEGORIES, STATUS } from './labels';

const numberOrUndefined = (text: string) => (text.trim() === '' ? undefined : Number(text));

/** Adiciona (sem `book`) ou edita um livro. Montado só quando aberto, então começa sempre limpo. */
export function BookDialog({
  book,
  onClose,
  onDeleted,
}: {
  book: Book | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [title, setTitle] = useState(book?.title ?? '');
  const [author, setAuthor] = useState(book?.author ?? '');
  const [category, setCategory] = useState(book?.category ?? '');
  const [total, setTotal] = useState(book ? String(book.totalPages) : '');
  const [current, setCurrent] = useState('');
  const [status, setStatus] = useState<BookStatus>(book?.status ?? 'reading');
  const [finishedOn, setFinishedOn] = useState(book?.finishedOn ?? '');
  const [link, setLink] = useState(book?.link ?? '');
  const [notes, setNotes] = useState(book?.notes ?? '');
  // Arquivo: troca. `null`: remove. `undefined`: mantém a capa atual.
  const [cover, setCover] = useState<File | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveBook();
  const remove = useDeleteBook();

  const hasCover = cover instanceof File || (cover === undefined && Boolean(book?.hasCover));

  function pickCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Permite escolher o mesmo arquivo de novo depois de removê-lo.
    event.target.value = '';
    if (!file) return;
    if (!(BOOK_COVER_TYPES as readonly string[]).includes(file.type)) {
      setError('Escolha uma imagem em JPEG ou PNG.');
      return;
    }
    if (file.size > READING_LIMITS.coverBytes) {
      setError('A imagem passa de 8 MB. Escolha uma menor.');
      return;
    }
    setError(null);
    setCover(file);
  }

  function submit() {
    const parsed = bookInputSchema.safeParse({
      title,
      author,
      category,
      totalPages: numberOrUndefined(total),
      currentPage: book || status === 'finished' ? undefined : numberOrUndefined(current),
      status,
      link: link.trim() || null,
      notes,
      rating: book?.rating ?? null,
      finishedOn: status === 'finished' ? finishedOn || null : null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    if ((parsed.data.currentPage ?? 0) > parsed.data.totalPages) {
      setError('A página atual passa do total de páginas.');
      return;
    }
    save.mutate(
      { id: book?.id, input: parsed.data, cover },
      {
        onSuccess: ({ coverError }) => {
          if (coverError) {
            toast.error(`O livro foi salvo, mas a capa não: ${errorMessage(coverError)}`);
          } else {
            toast.success(book ? 'Livro salvo.' : 'Livro na estante.');
          }
          onClose();
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <FormDialog
      title={book ? 'Editar livro' : 'Novo livro'}
      description="Nome, quantas páginas tem e onde você está. A capa é opcional."
      color="green"
      submitLabel={book ? 'Salvar' : 'Colocar na estante'}
      busy={save.isPending || remove.isPending}
      error={error}
      deleteLabel="Excluir o livro, o histórico e as citações"
      onDelete={
        book
          ? () =>
              remove.mutate(book.id, {
                onSuccess: () => {
                  toast.success('Livro excluído.');
                  onClose();
                  onDeleted?.();
                },
                onError: (e) => toast.error(errorMessage(e)),
              })
          : undefined
      }
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="flex items-start gap-4">
        <div className="w-24 shrink-0">
          {cover instanceof File ? (
            <CoverFrame>
              <BlobImage blob={cover} alt="Prévia da capa escolhida" className="size-full object-cover" />
            </CoverFrame>
          ) : book && cover === undefined ? (
            <BookCover book={book} />
          ) : (
            <CoverFrame>
              <DrawnCover title={title || 'Seu livro'} author={author} seed={book?.id ?? 'novo'} />
            </CoverFrame>
          )}
        </div>
        <div className="space-y-2">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm font-medium hover:bg-muted max-lg:min-h-11 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <ImagePlus className="size-4" aria-hidden />
            {hasCover ? 'Trocar capa' : 'Escolher capa'}
            <input
              type="file"
              accept={BOOK_COVER_TYPES.join(',')}
              className="sr-only"
              onChange={pickCover}
            />
          </label>
          {hasCover ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCover(book?.hasCover ? null : undefined)}
            >
              <Trash2 aria-hidden /> Remover capa
            </Button>
          ) : null}
          <p className="text-xs text-muted-foreground">
            JPEG ou PNG de até 8 MB. Sem imagem, desenhamos uma capa com o nome.
          </p>
        </div>
      </div>

      <Field label="Nome do livro" htmlFor="book-title">
        <Input
          id="book-title"
          autoFocus={!book}
          value={title}
          maxLength={READING_LIMITS.title}
          placeholder="Arquitetura Limpa"
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Autor (opcional)" htmlFor="book-author">
        <Input
          id="book-author"
          value={author}
          maxLength={READING_LIMITS.author}
          onChange={(e) => setAuthor(e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Total de páginas" htmlFor="book-total">
          <Input
            id="book-total"
            type="number"
            inputMode="numeric"
            min={1}
            max={READING_LIMITS.pages}
            value={total}
            onChange={(e) => {
              setTotal(e.target.value);
              setError(null);
            }}
          />
        </Field>
        <Field label="Situação" htmlFor="book-status">
          <NativeSelect
            id="book-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as BookStatus)}
          >
            {(Object.keys(STATUS) as BookStatus[]).map((key) => (
              <option key={key} value={key}>
                {STATUS[key].label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      {!book && status !== 'finished' ? (
        <Field label="Em que página você está? (opcional)" htmlFor="book-current">
          <Input
            id="book-current"
            type="number"
            inputMode="numeric"
            min={0}
            className="w-40"
            placeholder="0"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              setError(null);
            }}
          />
        </Field>
      ) : null}
      {status === 'finished' ? (
        <Field label="Terminei em (opcional)" htmlFor="book-finished">
          <Input
            id="book-finished"
            type="date"
            className="w-48"
            min="1900-01-01"
            max={todayKey()}
            value={finishedOn}
            onChange={(e) => setFinishedOn(e.target.value)}
          />
        </Field>
      ) : null}
      <Field label="Assunto (opcional)" htmlFor="book-category">
        <Input
          id="book-category"
          list="book-categories"
          value={category}
          maxLength={READING_LIMITS.category}
          placeholder="Arquitetura"
          onChange={(e) => setCategory(e.target.value)}
        />
        <datalist id="book-categories">
          {CATEGORIES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </Field>
      <Field label="Link do seu exemplar ou da editora (opcional)" htmlFor="book-link">
        <Input
          id="book-link"
          type="url"
          value={link}
          maxLength={READING_LIMITS.link}
          placeholder="https://"
          onChange={(e) => {
            setLink(e.target.value);
            setError(null);
          }}
        />
      </Field>
      <Field label="Anotações (opcional)" htmlFor="book-notes">
        <Textarea
          id="book-notes"
          rows={3}
          maxLength={READING_LIMITS.notes}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
