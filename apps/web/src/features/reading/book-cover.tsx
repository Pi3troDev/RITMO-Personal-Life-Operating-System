import type { Book } from '@ritmo/shared';
import { ImageOff } from 'lucide-react';
import { BlobImage } from '@/components/shared/blob-image';
import { cn } from '@/lib/utils';
import { useBookCover } from './api';

// Encadernações em tons fechados: distinguem os livros sem competir com as capas de verdade.
const BINDINGS = ['#2f4a46', '#413a57', '#2f425a', '#573538', '#57432f', '#343a42'] as const;

/** Sem foto, uma capa desenhada com o título, sempre da mesma cor para o mesmo livro. */
function binding(id: string) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  return BINDINGS[sum % BINDINGS.length]!;
}

/** A moldura com cara de livro: lombada, sombra e o miolo à direita. */
export function CoverFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'relative aspect-[2/3] w-full overflow-hidden rounded-l-[3px] rounded-r-lg bg-muted',
        'border border-border',
        className,
      )}
    >
      {children}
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
      <span className="line-clamp-5 break-words text-[clamp(0.8rem,1.1vw,1.05rem)] leading-tight">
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
