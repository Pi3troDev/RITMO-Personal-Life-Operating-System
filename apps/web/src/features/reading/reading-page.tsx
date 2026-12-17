import { READING_LIMITS, type Book } from '@ritmo/shared';
import { BookOpen, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBooks, useReadingSummary } from './api';
import { BookDetails } from './book-details';
import { BookDialog } from './book-dialog';
import { FinishedCelebration } from './finished-celebration';
import { ReadingCard } from './reading-card';
import { ReadingStats } from './reading-stats';
import { Shelf } from './shelf';

function EmptyShelf({ onCreate }: { onCreate: () => void }) {
  return (
    <section aria-labelledby="empty-shelf-title" className="surface-hero flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-[color-mix(in_oklab,var(--area-leitura)_22%,transparent)] text-[var(--area-leitura)]">
        <BookOpen className="size-8" aria-hidden />
      </span>
      <h2 id="empty-shelf-title" className="mt-5 font-serif text-3xl leading-tight">
        O que você está lendo?
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Coloque o primeiro livro na estante: o nome, quantas páginas tem e uma foto da capa. Depois é
        só dizer em que página parou.
      </p>
      <Button onClick={onCreate} className="mt-6 h-11 px-5">
        <Plus aria-hidden /> Adicionar meu primeiro livro
      </Button>
    </section>
  );
}

export function ReadingPage() {
  const books = useBooks();
  const summary = useReadingSummary();
  // `undefined`: fechado. `id: null`: criando.
  const [form, setForm] = useState<{ id: string | null }>();
  const [openId, setOpenId] = useState<string>();
  const [finished, setFinished] = useState<Book>();

  const list = books.data ?? [];
  const find = (id: string | null | undefined) => list.find((b) => b.id === id);
  const reading = list.filter((b) => b.status === 'reading');
  const opened = find(openId);
  const full = list.length >= READING_LIMITS.books;

  return (
    <>
      <PageHeader
        title="Leitura"
        description="O que você está lendo, onde parou e o que quer guardar de cada livro."
        actions={
          list.length > 0 ? (
            <Button onClick={() => setForm({ id: null })} disabled={full}>
              <Plus aria-hidden /> Adicionar livro
            </Button>
          ) : null
        }
      />
      {books.isPending ? (
        <div className="grid gap-4 md:grid-cols-2" aria-busy aria-label="Carregando">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      ) : null}
      {books.isError ? <ErrorState error={books.error} onRetry={() => void books.refetch()} /> : null}
      {books.data && list.length === 0 ? <EmptyShelf onCreate={() => setForm({ id: null })} /> : null}

      {list.length > 0 ? (
        <div className="space-y-8">
          {summary.data ? <ReadingStats summary={summary.data} /> : null}
          <section aria-labelledby="reading-now-title" className="space-y-4">
            <h2 id="reading-now-title" className="font-serif text-2xl">
              Lendo agora
            </h2>
            {reading.length === 0 ? (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Nenhum livro em leitura. Escolha um na estante e mude a situação para “Lendo”.
              </p>
            ) : (
              <ul className="grid gap-4 xl:grid-cols-2">
                {reading.map((book) => (
                  <ReadingCard
                    key={book.id}
                    book={book}
                    onOpen={() => setOpenId(book.id)}
                    onFinished={setFinished}
                  />
                ))}
              </ul>
            )}
          </section>
          <Shelf books={list} onOpen={(book) => setOpenId(book.id)} />
        </div>
      ) : null}

      {opened && !form ? (
        <BookDetails
          book={opened}
          onClose={() => setOpenId(undefined)}
          onEdit={() => setForm({ id: opened.id })}
          onFinished={(book) => {
            setOpenId(undefined);
            setFinished(book);
          }}
        />
      ) : null}
      {form ? (
        <BookDialog
          book={find(form.id) ?? null}
          onClose={() => setForm(undefined)}
          onDeleted={() => setOpenId(undefined)}
        />
      ) : null}
      {finished ? (
        <FinishedCelebration
          // A lista traz a versão mais nova (inclusive a nota escolhida aqui).
          book={find(finished.id) ?? finished}
          onClose={() => setFinished(undefined)}
        />
      ) : null}
    </>
  );
}
