import { DEV_BOARD_LIMITS, type DevBoardSummary } from '@ritmo/shared';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Pencil, Plus, Trash2, Workflow } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useBoards, useCreateBoard, useDeleteBoard, useRenameBoard } from './api';
import { BOARD_TEMPLATES, type BoardTemplate } from './templates';

type Open =
  | { kind: 'create' }
  | { kind: 'rename'; board: DevBoardSummary }
  | { kind: 'delete'; board: DevBoardSummary }
  | null;

export function BoardList({ onOpen }: { onOpen: (id: string) => void }) {
  const boards = useBoards();
  const [dialog, setDialog] = useState<Open>(null);
  const full = (boards.data?.length ?? 0) >= DEV_BOARD_LIMITS.count;
  const close = () => setDialog(null);

  return (
    <section aria-labelledby="boards-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="boards-title" className="text-lg font-semibold">
            Quadros
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            Desenhe fluxos, arquiteturas e rascunhos de telas. Tudo é salvo automaticamente.
          </p>
        </div>
        <Button onClick={() => setDialog({ kind: 'create' })} disabled={full}>
          <Plus aria-hidden /> Novo quadro
        </Button>
      </div>
      {full ? (
        <p className="text-sm text-muted-foreground">
          Você chegou a {DEV_BOARD_LIMITS.count} quadros. Apague um para criar outro.
        </p>
      ) : null}

      {boards.isPending ? (
        <RowsSkeleton rows={3} />
      ) : boards.isError ? (
        <ErrorState error={boards.error} onRetry={() => void boards.refetch()} />
      ) : boards.data.length === 0 ? (
        <EmptyState
          icon={Workflow}
          title="Nenhum quadro ainda"
          description="Comece em branco ou a partir de um modelo pronto."
          action={<Button onClick={() => setDialog({ kind: 'create' })}>Criar o primeiro quadro</Button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {boards.data.map((board) => (
            <li
              key={board.id}
              className="group relative flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <Workflow className="size-5 text-primary" aria-hidden />
              <div className="min-w-0">
                <h3 className="truncate font-medium">
                  {/* O botão cobre o cartão inteiro. */}
                  <button
                    type="button"
                    className="max-w-full truncate text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/60"
                    onClick={() => onOpen(board.id)}
                  >
                    {board.name}
                  </button>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {board.nodeCount === 1 ? '1 elemento' : `${board.nodeCount} elementos`} · salvo{' '}
                  {formatDistanceToNow(new Date(board.updatedAt), { addSuffix: true, locale: ptBR })}
                </p>
              </div>
              <div className="relative z-10 -mb-1 flex gap-1 self-end">
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-lg:size-11"
                  aria-label={`Renomear ${board.name}`}
                  onClick={() => setDialog({ kind: 'rename', board })}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-lg:size-11"
                  aria-label={`Apagar ${board.name}`}
                  onClick={() => setDialog({ kind: 'delete', board })}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === 'create' ? (
        <CreateDialog
          onClose={close}
          onCreated={(id) => {
            close();
            onOpen(id);
          }}
        />
      ) : null}
      {dialog?.kind === 'rename' ? <RenameDialog board={dialog.board} onClose={close} /> : null}
      {dialog?.kind === 'delete' ? <DeleteDialog board={dialog.board} onClose={close} /> : null}
    </section>
  );
}

function CreateDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const create = useCreateBoard();
  const [template, setTemplate] = useState<BoardTemplate>(BOARD_TEMPLATES[0]);
  const [name, setName] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(
      { name: name.trim() || template.suggestedName, document: template.create() },
      {
        onSuccess: (board) => onCreated(board.id),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo quadro</DialogTitle>
          <DialogDescription>Escolha um modelo. Dá para mudar tudo depois.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">Modelo</legend>
            {BOARD_TEMPLATES.map((option) => (
              <label
                key={option.id}
                className={cn(
                  'cursor-pointer rounded-lg border p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/60',
                  template.id === option.id ? 'border-primary bg-primary-soft' : 'hover:bg-muted',
                )}
              >
                <input
                  type="radio"
                  name="template"
                  className="sr-only"
                  checked={template.id === option.id}
                  onChange={() => setTemplate(option)}
                />
                <span className="block text-sm font-medium">{option.name}</span>
                <span className="block text-xs text-muted-foreground">{option.description}</span>
              </label>
            ))}
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="board-name">Nome</Label>
            <Input
              id="board-name"
              value={name}
              maxLength={DEV_BOARD_LIMITS.name}
              placeholder={template.suggestedName}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={create.isPending}>
              Criar quadro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RenameDialog({ board, onClose }: { board: DevBoardSummary; onClose: () => void }) {
  const rename = useRenameBoard();
  const [name, setName] = useState(board.name);

  function submit(event: FormEvent) {
    event.preventDefault();
    rename.mutate(
      { id: board.id, name: name.trim() },
      { onSuccess: onClose, onError: (error) => toast.error(errorMessage(error)) },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renomear quadro</DialogTitle>
          <DialogDescription className="sr-only">Escreva o novo nome.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="board-rename">Nome</Label>
            <Input
              id="board-rename"
              value={name}
              required
              maxLength={DEV_BOARD_LIMITS.name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!name.trim() || rename.isPending}>
              Salvar nome
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ board, onClose }: { board: DevBoardSummary; onClose: () => void }) {
  const remove = useDeleteBoard();
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Apagar “{board.name}”?</DialogTitle>
          <DialogDescription>O desenho inteiro será apagado. Não dá para desfazer.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(board.id, {
                onSuccess: onClose,
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            Apagar quadro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
