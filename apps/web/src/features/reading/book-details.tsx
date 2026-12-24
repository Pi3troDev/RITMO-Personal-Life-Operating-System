import { bookQuoteInputSchema, READING_LIMITS, type Book, type BookStatus } from '@ritmo/shared';
import { ArrowLeft, ExternalLink, Pencil, Quote, Star, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { hostOf } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/features/studies/form-dialog';
import { formatShortDate, fromDateKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import {
  toBookInput,
  useAddQuote,
  useBookLogs,
  useBookQuotes,
  useDeleteLog,
  useDeleteQuote,
  useSaveBook,
} from './api';
import { BookCover } from './book-cover';
import { paceText, STATUS } from './labels';
import { PageUpdater } from './page-updater';

const showError = (e: unknown) => toast.error(errorMessage(e));

/** A nota de 1 a 5; clicar na nota atual a apaga. */
export function Stars({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div role="group" aria-label="Sua nota" className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
          aria-pressed={value === n}
          onClick={() => onChange(value === n ? null : n)}
          className="rounded-md p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <Star
            aria-hidden
            className={cn(
              'size-6 transition-colors',
              value && n <= value ? 'fill-[var(--amber)] text-[var(--amber)]' : 'text-muted-foreground',
            )}
          />
        </button>
      ))}
    </div>
  );
}

function Quotes({ book }: { book: Book }) {
  const { data, isPending, isError } = useBookQuotes(book.id);
  const add = useAddQuote(book.id);
  const remove = useDeleteQuote(book.id);
  const [text, setText] = useState('');
  const [page, setPage] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = bookQuoteInputSchema.safeParse({
      text,
      page: page.trim() === '' ? null : Number(page),
      comment,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    add.mutate(parsed.data, {
      onSuccess: () => {
        setText('');
        setPage('');
        setComment('');
        setError(null);
      },
      onError: showError,
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} noValidate className="space-y-2">
        <Textarea
          aria-label="Citação"
          rows={3}
          maxLength={READING_LIMITS.quote}
          placeholder="Um trecho que você quer guardar"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Input
          aria-label="Comentário sobre a citação"
          maxLength={READING_LIMITS.comment}
          placeholder="Por que marcou? (opcional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <div className="flex gap-2">
          <Input
            aria-label="Página da citação"
            type="number"
            inputMode="numeric"
            min={1}
            className="w-28"
            placeholder="Página"
            value={page}
            onChange={(e) => setPage(e.target.value)}
          />
          <Button type="submit" disabled={add.isPending}>
            <Quote aria-hidden /> Guardar
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>

      {isPending ? <p className="text-sm text-muted-foreground">Carregando…</p> : null}
      {isError ? <p className="text-sm text-destructive">Não foi possível carregar.</p> : null}
      {data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma citação guardada ainda.</p>
      ) : null}
      <ul className="space-y-3">
        {data?.map((quote) => (
          <li key={quote.id} className="rounded-xl border-l-4 border-primary bg-muted/60 p-3">
            <blockquote className="whitespace-pre-wrap break-words text-base">
              {quote.text}
            </blockquote>
            {quote.comment ? (
              <p className="mt-1 break-words text-sm text-muted-foreground">{quote.comment}</p>
            ) : null}
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {quote.page ? `Página ${quote.page}` : ''}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Apagar citação"
                onClick={() => remove.mutate(quote.id, { onError: showError })}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function History({ book }: { book: Book }) {
  const { data, isPending, isError } = useBookLogs(book.id);
  const remove = useDeleteLog(book.id);
  if (isPending) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (isError) return <p className="text-sm text-destructive">Não foi possível carregar.</p>;
  if (!data?.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Salve a página em que parou e cada dia de leitura aparece aqui.
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {data.map((log) => (
        <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span className="min-w-24 font-medium">{formatShortDate(fromDateKey(log.date))}</span>
          <span className="flex-1 text-muted-foreground tabular">
            da {log.startPage} à {log.endPage}
          </span>
          <strong className="tabular">{log.pages} pág.</strong>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Apagar o registro de ${formatShortDate(fromDateKey(log.date))}`}
            onClick={() => remove.mutate(log.id, { onError: showError })}
          >
            <Trash2 aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** Tudo sobre um livro: marcador, situação, nota, anotações, citações e histórico. */
export function BookDetails({
  book,
  onClose,
  onEdit,
  onFinished,
}: {
  book: Book;
  onClose: () => void;
  onEdit: () => void;
  onFinished: (book: Book) => void;
}) {
  const save = useSaveBook();
  const pace = paceText(book);
  const change = (patch: { status?: BookStatus; rating?: number | null }) =>
    save.mutate(
      { id: book.id, input: { ...toBookInput(book), ...patch } },
      { onError: showError },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] flex-col gap-5 overflow-y-auto sm:max-w-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Voltar" onClick={onClose}>
            <ArrowLeft aria-hidden />
          </Button>
          <Button type="button" variant="outline" onClick={onEdit}>
            <Pencil aria-hidden /> Editar
          </Button>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="mx-auto w-40 shrink-0 sm:mx-0">
            <BookCover book={book} />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              {book.category ? <p className="eyebrow">{book.category}</p> : null}
              <DialogTitle className="text-2xl font-semibold leading-tight tracking-tight">{book.title}</DialogTitle>
              <DialogDescription>{book.author || 'Autor não informado'}</DialogDescription>
            </div>
            <div className="space-y-1">
              <p className="text-sm tabular">
                Página {book.currentPage} de {book.totalPages} · <strong>{book.progress}%</strong>
              </p>
              <ProgressBar value={book.progress} className="h-2.5" label="Progresso" />
              {pace ? <p className="text-xs text-muted-foreground">{pace}</p> : null}
              {book.finishedOn ? (
                <p className="text-xs text-muted-foreground">
                  Terminado em {formatShortDate(fromDateKey(book.finishedOn))}.
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <NativeSelect
                aria-label="Situação"
                className="w-40"
                value={book.status}
                disabled={save.isPending}
                onChange={(e) => change({ status: e.target.value as BookStatus })}
              >
                {(Object.keys(STATUS) as BookStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {STATUS[key].label}
                  </option>
                ))}
              </NativeSelect>
              <Stars value={book.rating} onChange={(rating) => change({ rating })} />
            </div>
            {book.link ? (
              <a
                href={book.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                <ExternalLink className="size-4" aria-hidden /> Abrir em {hostOf(book.link)}
              </a>
            ) : null}
          </div>
        </div>

        {book.status !== 'finished' ? (
          <PageUpdater key={book.currentPage} book={book} onFinished={onFinished} />
        ) : null}
        {book.notes ? (
          <p className="whitespace-pre-wrap break-words rounded-xl bg-muted p-3 text-sm">{book.notes}</p>
        ) : null}

        <Tabs defaultValue="quotes">
          <TabsList>
            <TabsTrigger value="quotes">Citações</TabsTrigger>
            <TabsTrigger value="history">Histórico</TabsTrigger>
          </TabsList>
          <TabsContent value="quotes" className="pt-3">
            <Quotes book={book} />
          </TabsContent>
          <TabsContent value="history" className="pt-3">
            <History book={book} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
