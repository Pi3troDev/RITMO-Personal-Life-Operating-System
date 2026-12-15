import type { ReactNode, Ref } from 'react';
import { cn } from '@/lib/utils';

/**
 * Cartão com frente e verso. O giro é só uma transição de `transform` (sem filtros nem animação
 * contínua) e some para quem prefere menos movimento. A face escondida fica `inert`: nem o teclado
 * nem o leitor de tela chegam nela.
 */
export function FlipCard({
  flipped,
  front,
  back,
  backRef,
  className,
}: {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
  /** Para levar o foco ao verso quando ele aparece. */
  backRef?: Ref<HTMLDivElement>;
  className?: string;
}) {
  const face = 'col-start-1 row-start-1 [backface-visibility:hidden]';
  return (
    <div className={cn('[perspective:1400px]', className)}>
      <div
        className={cn(
          'grid [transform-style:preserve-3d] transition-transform duration-500 ease-out motion-reduce:transition-none',
          flipped && '[transform:rotateY(180deg)]',
        )}
      >
        <div className={face} inert={flipped} aria-hidden={flipped}>
          {front}
        </div>
        <div
          ref={backRef}
          tabIndex={-1}
          className={cn(face, 'outline-none [transform:rotateY(180deg)]')}
          inert={!flipped}
          aria-hidden={!flipped}
        >
          {back}
        </div>
      </div>
    </div>
  );
}
