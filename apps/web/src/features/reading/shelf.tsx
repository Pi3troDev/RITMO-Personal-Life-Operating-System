import type { Book, BookStatus } from '@ritmo/shared';
import { Search, Star } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { BookCover } from './book-cover';
import { STATUS } from './labels';

type Filter = 'all' | BookStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'reading', label: STATUS.reading.label },
  { value: 'want_to_read', label: STATUS.want_to_read.label },
  { value: 'paused', label: 'Pausados' },
  { value: 'finished', label: 'Lidos' },
];

/** Busca sem ligar para acentos nem maiúsculas. */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');

/** A estante: todos os livros, pela capa. */
export function Shelf({ books, onOpen }: { books: Book[]; onOpen: (book: Book) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const wanted = plain(query.trim());
  const shown = books.filter(
    (book) =>
      (filter === 'all' || book.status === filter) &&
      (!wanted || plain(`${book.title} ${book.author} ${book.category}`).includes(wanted)),
  );

  return (
    <section aria-labelledby="shelf-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="shelf-title" className="font-serif text-2xl">
          Sua estante
        </h2>
        <label className="relative w-full sm:w-64">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Buscar na estante"
            placeholder="Nome, autor ou assunto"
            className="pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
        {FILTERS.map(({ value, label }) => {
          const count = value === 'all' ? books.length : books.filter((b) => b.status === value).length;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                'min-h-9 rounded-full border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/60 max-lg:min-h-11',
                filter === value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-primary',
              )}
            >
              {label} <span className="tabular opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nenhum livro aqui.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-y-6 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-7">
          {shown.map((book) => (
            <li key={book.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onOpen(book)}
                aria-label={`Abrir ${book.title}`}
                className="group block rounded-lg px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/60 sm:px-3"
              >
                <span className="block transition-transform duration-300 motion-safe:group-hover:-translate-y-2 motion-safe:group-hover:-rotate-1">
                  <BookCover book={book} />
                </span>
              </button>
              {/* A prateleira: cada livro desenha o seu pedaço, e juntos viram uma tábua só. */}
              <span
                aria-hidden
                className="block h-2.5 bg-gradient-to-b from-[#a9764a] to-[#5f3f26] shadow-[0_10px_14px_-6px_rgb(0_0_0/0.55)]"
              />
              <div className="px-2 pt-2 sm:px-3">
                <p className="line-clamp-2 text-sm font-medium leading-snug">{book.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs" style={{ color: STATUS[book.status].tone }}>
                  {STATUS[book.status].label}
                  {book.status === 'reading' || book.status === 'paused' ? ` · ${book.progress}%` : null}
                  {book.rating ? (
                    <span className="ml-1 inline-flex items-center gap-0.5 text-[var(--amber)]">
                      <Star className="size-3 fill-current" aria-hidden /> {book.rating}
                    </span>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
