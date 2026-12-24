import type { Dream } from '@ritmo/shared';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { DreamPhoto } from './dream-photo';
import { dreamDateText } from './summary';

/** Quanto tempo cada sonho fica na tela. */
export const SLIDE_MS = 7000;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(REDUCED_MOTION).matches ?? false,
  );
}

const CONTROL =
  'flex size-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white';

/**
 * Tela cheia, um sonho por vez, passando sozinho. Quem prefere menos movimento começa com a
 * passagem parada e sem transições. Montado só quando aberto.
 */
export function InspirationMode({ dreams, onClose }: { dreams: Dream[]; onClose: () => void }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  // `null`: a pessoa ainda não escolheu, vale a preferência do sistema.
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  const content = useRef<HTMLDivElement>(null);
  const count = dreams.length;
  const current = index % count;
  const dream = dreams[current]!;
  const date = dreamDateText(dream);

  useEffect(() => {
    if (!playing || count < 2) return;
    // Recomeça a contar a cada troca, inclusive as feitas à mão.
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [playing, index, count]);

  const step = (by: number) => setIndex((i) => (i + by + count) % count);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') step(1);
    else if (event.key === 'ArrowLeft') step(-1);
    // Com o foco num botão, a barra de espaço já o aciona.
    else if (event.key === ' ' && event.target === content.current) {
      event.preventDefault();
      setChoice(!playing);
    }
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          ref={content}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            content.current?.focus();
          }}
          className="fixed inset-0 z-50 flex flex-col bg-black text-white outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Modo inspiração</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Um sonho por vez. Use as setas para trocar e Esc para sair.
          </DialogPrimitive.Description>

          {/* Parado, o leitor de tela anuncia a troca; passando sozinho, ficaria falando sem parar. */}
          <div
            aria-live={playing ? 'off' : 'polite'}
            className="relative min-h-0 flex-1 overflow-hidden"
          >
            <div
              key={dream.id}
              className="absolute inset-0 animate-in fade-in-0 duration-700 motion-reduce:animate-none"
            >
              {/* A foto aparece inteira; uma cópia desfocada preenche o que sobra, sem faixas pretas. */}
              {dream.hasImage ? (
                <div aria-hidden className="absolute inset-0 scale-110 opacity-60 blur-2xl">
                  <DreamPhoto dream={dream} />
                </div>
              ) : null}
              <DreamPhoto dream={dream} fit="contain" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent px-6 pb-4 pt-24 text-center">
                <p className="mx-auto max-w-3xl text-3xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
                  {dream.title}
                </p>
                {dream.why ? (
                  <p className="mx-auto mt-3 line-clamp-4 max-w-2xl text-sm text-white/85 sm:text-base">
                    {dream.why}
                  </p>
                ) : null}
                <p className="mt-3 text-sm text-white/70 tabular">
                  {date ? `${date} · ` : ''}
                  {Math.round(dream.progress)}%
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <button
              type="button"
              aria-label="Sonho anterior"
              onClick={() => step(-1)}
              className={CONTROL}
            >
              <ChevronLeft aria-hidden />
            </button>
            <button
              type="button"
              aria-label={playing ? 'Pausar' : 'Passar sozinho'}
              onClick={() => setChoice(!playing)}
              className={CONTROL}
            >
              {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            </button>
            <button
              type="button"
              aria-label="Próximo sonho"
              onClick={() => step(1)}
              className={CONTROL}
            >
              <ChevronRight aria-hidden />
            </button>
            <span className="min-w-12 text-center text-sm text-white/70 tabular">
              {current + 1} de {count}
            </span>
          </div>

          <DialogPrimitive.Close
            aria-label="Sair do modo inspiração"
            className={`${CONTROL} absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))]`}
          >
            <X aria-hidden />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
