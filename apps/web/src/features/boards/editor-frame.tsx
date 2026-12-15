/** Tela cheia de espera ou de erro, antes de o editor existir. */
import { ArrowLeft } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function EditorFrame({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <Dialog.Root open onOpenChange={(open) => (open ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-background p-6"
        >
          <Dialog.Title className="sr-only">Editor de quadro</Dialog.Title>
          {children}
          <Button variant="outline" onClick={onClose}>
            <ArrowLeft aria-hidden /> Voltar aos quadros
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
