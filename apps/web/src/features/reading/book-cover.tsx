import type { Book } from '@ritmo/shared';
import { ImageOff } from 'lucide-react';
import { BlobImage } from '@/components/shared/blob-image';
import { cn } from '@/lib/utils';
import { useBookCover } from './api';

const BINDINGS = [
  ['#0f766e', '#134e4a'],
  ['#6d28d9', '#4c1d95'],
  ['#1d4ed8', '#1e3a8a'],
  ['#be123c', '#881337'],
  ['#b45309', '#78350f'],
  ['#334155', '#0f172a'],
] as const;

/** Sem foto, uma capa desenhada com o título, sempre da mesma cor para o mesmo livro. */
function binding(id: string) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  const [from, to] = BINDINGS[sum % BINDINGS.length]!;
  return `linear-gradient(150deg, ${from}, ${to})`;
}

/** A moldura com cara de livro: lombada, sombra e o miolo à direita. */
export function CoverFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'relative aspect-[2/3] w-full overflow-hidden rounded-l-[3px] rounded-r-lg bg-muted',
        'shadow-[0_18px_30px_-16px_rgb(0_0_0/0.65),3px_2px_0_-1px_#e7e2d6]',
        className,
      )}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/45 via-white/20 to-transparent"
      />
    </div>
  );
}

export function DrawnCover({ title, author, seed }: { title: string; author: string; seed: string }) {
  return (
    <div
      aria-hidden
      className="flex size-full flex-col justify-between gap-2 py-3 pl-4 pr-3 text-white"
      style={{ background: binding(seed) }}
    >
      <span className="line-clamp-5 break-words font-serif text-[clamp(0.8rem,1.1vw,1.05rem)] leading-tight">
        {title}
      </span>
      <span className="line-clamp-2 text-[10px] uppercase tracking-widest text-white/70">{author}</span>
    </div>
  );
}

export function BookCover({ book, className }: { book: Book; className?: string }) {
  const image = useBookCover(book);
  return (
    <CoverFrame className={className}>
      {book.hasCover && image.data ? (
        <BlobImage blob={image.data} alt={`Capa de ${book.title}`} className="size-full object-cover" />
      ) : book.hasCover && image.isPending ? (
        <div className="size-full animate-pulse bg-muted" />
      ) : image.isError ? (
        <span className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-muted-foreground">
          <ImageOff className="size-5" aria-hidden />
          Capa indisponível
        </span>
      ) : (
        <DrawnCover title={book.title} author={book.author} seed={book.id} />
      )}
    </CoverFrame>
  );
}
