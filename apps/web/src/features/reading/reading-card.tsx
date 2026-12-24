import type { Book } from '@ritmo/shared';
import { ProgressBar } from '@/components/shared/progress';
import { BookCover } from './book-cover';
import { paceText } from './labels';
import { PageUpdater } from './page-updater';

/** Um livro em leitura, com destaque e o marcador à mão. */
export function ReadingCard({
  book,
  onOpen,
  onFinished,
}: {
  book: Book;
  onOpen: () => void;
  onFinished: (book: Book) => void;
}) {
  const pace = paceText(book);
  return (
    <li className="surface flex gap-4 p-4 sm:gap-5 sm:p-5">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Abrir ${book.title}`}
        className="w-24 shrink-0 self-start rounded-lg outline-none transition-transform focus-visible:ring-3 focus-visible:ring-ring/60 motion-safe:hover:-translate-y-1 motion-safe:hover:-rotate-2 sm:w-32"
      >
        <BookCover book={book} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="min-w-0">
          {book.category ? <p className="eyebrow">{book.category}</p> : null}
          <h3 className="line-clamp-2 text-xl font-semibold leading-tight tracking-tight">{book.title}</h3>
          {book.author ? <p className="truncate text-sm text-muted-foreground">{book.author}</p> : null}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm tabular">
              Página <strong className="text-lg">{book.currentPage}</strong> de {book.totalPages}
            </p>
            <p className="text-2xl font-semibold tabular text-primary">{book.progress}%</p>
          </div>
          <ProgressBar value={book.progress} className="h-2.5" label={`Progresso de ${book.title}`} />
        </div>
        <PageUpdater key={book.currentPage} book={book} onFinished={onFinished} />
        {pace ? <p className="text-xs text-muted-foreground">{pace}</p> : null}
      </div>
    </li>
  );
}
