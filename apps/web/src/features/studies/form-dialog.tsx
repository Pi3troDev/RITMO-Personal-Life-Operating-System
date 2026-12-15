import type { PaletteColor } from '@ritmo/shared';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useState, type ComponentProps, type FormEvent, type ReactNode } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export const DATE_MIN = '2000-01-01';

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

/** O seletor do próprio navegador: no celular abre a roleta nativa. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      {...props}
      className={cn(
        'h-9 w-full min-w-0 rounded-lg border border-input bg-popover px-2 text-sm text-popover-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:h-11 max-lg:text-base',
        className,
      )}
    />
  );
}

/** A moldura dos formulários de Estudos, igual à de Objetivos. Montada só quando aberta. */
export function FormDialog({
  title,
  description,
  color = 'sky',
  submitLabel,
  busy,
  error,
  deleteLabel,
  onDelete,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  description: string;
  color?: PaletteColor;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  /** O que o segundo clique apaga; sem `onDelete`, não há botão de excluir. */
  deleteLabel?: string;
  onDelete?: () => void;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] flex-col overflow-y-auto sm:max-w-lg"
        style={paletteTone(color)}
      >
        <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex items-center gap-3 bg-popover px-4 py-3">
          <Button type="button" variant="outline" size="icon" aria-label="Voltar" onClick={onClose}>
            <ArrowLeft aria-hidden />
          </Button>
          <DialogTitle>{title}</DialogTitle>
        </div>
        <DialogDescription>{description}</DialogDescription>
        <form onSubmit={submit} noValidate className="space-y-4">
          {children}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {onDelete ? (
            <div className="border-t pt-3">
              <Button
                type="button"
                variant={confirming ? 'destructive' : 'ghost'}
                size="sm"
                onClick={() => (confirming ? onDelete() : setConfirming(true))}
              >
                <Trash2 aria-hidden />
                {confirming ? deleteLabel : 'Excluir'}
              </Button>
            </div>
          ) : null}
          <DialogFooter className="sticky -bottom-4 bg-popover">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando…' : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
