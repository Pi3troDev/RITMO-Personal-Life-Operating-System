import type { Dream } from '@ritmo/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { DreamPhoto } from './dream-photo';

const COLORS = ['var(--primary)', 'var(--violet)', 'var(--sky)', 'var(--coral)', 'var(--amber)'];

/** Posições fixas (sem sorteio): a comemoração é igual a cada vez e não muda ao redesenhar. */
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 9) * 0.12}s`,
  duration: `${2 + (i % 5) * 0.3}s`,
  color: COLORS[i % COLORS.length]!,
}));

/** A pequena festa de quando um sonho vira realidade. Quem prefere menos movimento não vê o confete. */
export function Celebration({ dream, onClose }: { dream: Dream; onClose: () => void }) {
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
        <div className="relative mx-auto aspect-square w-48 overflow-hidden rounded-2xl">
          <DreamPhoto dream={dream} />
        </div>
        <DialogTitle className="text-xl font-semibold tracking-tight">Você realizou um sonho!</DialogTitle>
        <DialogDescription>
          {dream.title}. Guarde este momento: ele agora aparece colorido no seu mural.
        </DialogDescription>
        <Button onClick={onClose} autoFocus className="relative mx-auto">
          Que alegria
        </Button>
      </DialogContent>
    </Dialog>
  );
}
