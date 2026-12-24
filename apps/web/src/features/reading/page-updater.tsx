import type { Book } from '@ritmo/shared';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/http';
import { useSetPage } from './api';

/**
 * "Parei na página…": o jeito rápido de avançar. Montar com `key={book.currentPage}`, para o campo
 * acompanhar a página salva.
 */
export function PageUpdater({ book, onFinished }: { book: Book; onFinished: (book: Book) => void }) {
  const [page, setPage] = useState(String(book.currentPage));
  const save = useSetPage();

  function send(next: number) {
    if (!Number.isInteger(next) || next < 0 || next > book.totalPages) {
      toast.error(`Informe uma página de 0 a ${book.totalPages}.`);
      return;
    }
    if (next === book.currentPage) return;
    save.mutate(
      { id: book.id, page: next },
      {
        onSuccess: (saved) => {
          if (saved?.status === 'finished' && book.status !== 'finished') {
            onFinished(saved);
          } else {
            toast.success(`Marcador na página ${next}.`);
          }
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    send(page.trim() === '' ? Number.NaN : Number(page));
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        Parei na
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={book.totalPages}
          value={page}
          aria-label={`Página atual de ${book.title}`}
          className="w-24 tabular"
          onChange={(e) => setPage(e.target.value)}
        />
      </label>
      <Button type="submit" variant="outline" disabled={save.isPending}>
        {save.isPending ? 'Salvando…' : 'Salvar'}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={save.isPending || book.currentPage >= book.totalPages}
        onClick={() => send(Math.min(book.totalPages, book.currentPage + 10))}
      >
        +10 páginas
      </Button>
    </form>
  );
}
