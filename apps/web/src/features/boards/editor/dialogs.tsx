import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { errorMessage } from '@/lib/http';

/** 409: outra aba salvou antes. Nada é sobrescrito sem a pessoa escolher. */
export function ConflictDialog({
  onReload,
  onOverwrite,
}: {
  onReload: () => Promise<void>;
  onOverwrite: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const run = (action: () => Promise<void>) => () => {
    setBusy(true);
    void action().finally(() => setBusy(false));
  };

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Este quadro foi salvo em outro lugar</DialogTitle>
          <DialogDescription>
            Outra aba ou aparelho gravou uma versão mais nova. Escolha qual fica: a outra será perdida.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={run(onOverwrite)}>
            Manter a minha
          </Button>
          <Button disabled={busy} onClick={run(onReload)}>
            Carregar a mais nova
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LeaveDialog({
  error,
  onStay,
  onLeave,
}: {
  error: unknown;
  onStay: () => void;
  onLeave: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onStay())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sair sem salvar?</DialogTitle>
          <DialogDescription>
            As últimas mudanças não foram salvas. {error ? errorMessage(error) : ''}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="destructive" onClick={onLeave}>
            Sair mesmo assim
          </Button>
          <Button onClick={onStay}>Continuar no quadro</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const SHORTCUTS: [string, string][] = [
  ['Duplo clique ou F2', 'Editar o texto'],
  ['Shift + arrastar', 'Selecionar uma área'],
  ['Ctrl + clique', 'Somar à seleção'],
  ['L', 'Ligar os selecionados'],
  ['Delete', 'Apagar'],
  ['Ctrl + D', 'Duplicar'],
  ['Ctrl + C / Ctrl + V', 'Copiar e colar'],
  ['Ctrl + A', 'Selecionar tudo'],
  ['Ctrl + Z / Ctrl + Shift + Z', 'Desfazer e refazer'],
  ['Setas', 'Mover o que está selecionado'],
  ['Espaço + arrastar', 'Andar pelo quadro'],
  ['+ / − / 0', 'Aproximar, afastar, ver tudo'],
  ['Ctrl + S', 'Salvar agora'],
  ['Esc', 'Limpar a seleção'],
];

export function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atalhos do teclado</DialogTitle>
          <DialogDescription>No Mac, use ⌘ no lugar de Ctrl.</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {SHORTCUTS.map(([keys, action]) => (
            <div key={keys} className="contents">
              <dt className="font-medium">{keys}</dt>
              <dd className="text-muted-foreground">{action}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
