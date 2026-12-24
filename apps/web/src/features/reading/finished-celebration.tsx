import type { Book } from '@ritmo/shared';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorMessage } from '@/lib/http';
import { toBookInput, useSaveBook } from './api';
import { BookCover } from './book-cover';
import { Stars } from './book-details';

const COLORS = ['var(--primary)', 'var(--violet)', 'var(--sky)', 'var(--coral)', 'var(--amber)'];

/** Posições fixas (sem sorteio): a comemoração é igual a cada vez e não muda ao redesenhar. */
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 9) * 0.12}s`,
  duration: `${2 + (i % 5) * 0.3}s`,
  color: COLORS[i % COLORS.length]!,
}));

/** A festa de quando se vira a última página, já pedindo a nota. */
export function FinishedCelebration({ book, onClose }: { book: Book; onClose: () => void }) {
  const save = useSaveBook();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="overflow-hidden text-center sm:max-w-sm">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
          aria-hidden
        >
          {CONFETTI.map((piece, i) => (
            <span
              key={i}
              className="confetti"
              style={{
                left: piece.left,
                background: piece.color,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
              }}
            />
          ))}
        </div>
        <div className="relative mx-auto w-32">
          <BookCover book={book} />
        </div>
        <DialogTitle className="text-xl font-semibold tracking-tight">Livro terminado!</DialogTitle>
        <DialogDescription>{book.title}. Que nota ele merece?</DialogDescription>
        <div className="relative mx-auto">
          <Stars
            value={book.rating}
            onChange={(rating) =>
              save.mutate(
                { id: book.id, input: { ...toBookInput(book), rating } },
                { onError: (e) => toast.error(errorMessage(e)) },
              )
            }
          />
        </div>
        <Button onClick={onClose} autoFocus className="relative mx-auto">
          Concluir
        </Button>
      </DialogContent>
    </Dialog>
  );
}
