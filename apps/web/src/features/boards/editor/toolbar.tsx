import { DEV_BOARD_LIMITS } from '@ritmo/shared';
import { useReactFlow, useViewport } from '@xyflow/react';
import {
  ArrowLeft,
  Check,
  CircleAlert,
  CircleHelp,
  Download,
  Eye,
  LoaderCircle,
  Maximize,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Undo2,
} from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/http';
import type { SaverState } from '../saver';

interface ToolbarProps {
  name: string;
  onRename: (name: string) => void;
  save: SaverState;
  onRetry: () => void;
  editable: boolean;
  onToggleEditable: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onExport: () => void;
  onHelp: () => void;
  onClose: () => void;
}

const TOUCH = 'max-md:size-11';

export function Toolbar(props: ToolbarProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b bg-card px-2 py-1.5">
      <Button
        variant="ghost"
        size="icon"
        className={TOUCH}
        aria-label="Voltar aos quadros"
        onClick={props.onClose}
      >
        <ArrowLeft aria-hidden />
      </Button>
      <NameField name={props.name} onRename={props.onRename} />
      <SaveStatus save={props.save} onRetry={props.onRetry} />

      <div className="ml-auto flex items-center gap-1">
        {props.editable ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className={TOUCH}
              aria-label="Desfazer"
              title="Desfazer (Ctrl+Z)"
              disabled={!props.canUndo}
              onClick={props.onUndo}
            >
              <Undo2 aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={TOUCH}
              aria-label="Refazer"
              title="Refazer (Ctrl+Shift+Z)"
              disabled={!props.canRedo}
              onClick={props.onRedo}
            >
              <Redo2 aria-hidden />
            </Button>
          </>
        ) : null}
        <Zoom onFit={props.onFit} />
        <Button
          variant="ghost"
          size="icon"
          className={TOUCH}
          aria-label="Exportar PNG"
          title="Exportar PNG"
          onClick={props.onExport}
        >
          <Download aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="max-md:hidden"
          aria-label="Atalhos do teclado"
          title="Atalhos do teclado (?)"
          onClick={props.onHelp}
        >
          <CircleHelp aria-hidden />
        </Button>
        <Button variant="outline" className="max-md:min-h-11" onClick={props.onToggleEditable}>
          {props.editable ? <Eye aria-hidden /> : <Pencil aria-hidden />}
          {props.editable ? 'Só ver' : 'Editar'}
        </Button>
      </div>
    </header>
  );
}

function Zoom({ onFit }: { onFit: () => void }) {
  const flow = useReactFlow();
  const { zoom } = useViewport();
  return (
    <div role="group" aria-label="Zoom" className="flex items-center">
      <Button
        variant="ghost"
        size="icon"
        className="max-md:hidden"
        aria-label="Diminuir zoom"
        onClick={() => void flow.zoomOut()}
      >
        <Minus aria-hidden />
      </Button>
      <span className="tabular w-11 text-center text-xs text-muted-foreground max-md:hidden">
        {Math.round(zoom * 100)}%
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="max-md:hidden"
        aria-label="Aumentar zoom"
        onClick={() => void flow.zoomIn()}
      >
        <Plus aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" className={TOUCH} aria-label="Ver o quadro inteiro" onClick={onFit}>
        <Maximize aria-hidden />
      </Button>
    </div>
  );
}

function NameField({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    const next = draft?.trim();
    if (next) onRename(next);
    setDraft(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') event.currentTarget.blur();
    if (event.key === 'Escape') setDraft(null);
  }

  return (
    <input
      aria-label="Nome do quadro"
      value={draft ?? name}
      maxLength={DEV_BOARD_LIMITS.name}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={onKeyDown}
      className="h-9 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-base font-medium outline-none hover:border-border focus-visible:border-ring md:max-w-80"
    />
  );
}

function SaveStatus({ save, onRetry }: { save: SaverState; onRetry: () => void }) {
  if (save.status === 'error' || save.status === 'conflict') {
    return (
      <span role="alert" className="flex items-center gap-2 text-xs text-destructive">
        <CircleAlert className="size-4 shrink-0" aria-hidden />
        <span className="max-w-64 truncate" title={errorMessage(save.error)}>
          {save.status === 'conflict' ? 'Salvo em outra aba' : `Não salvou: ${errorMessage(save.error)}`}
        </span>
        {save.status === 'error' ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Tentar de novo
          </Button>
        ) : null}
      </span>
    );
  }
  const busy = save.status !== 'saved';
  return (
    <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {busy ? (
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
      ) : (
        <Check className="size-3.5 text-success" aria-hidden />
      )}
      <span className="max-sm:sr-only">{busy ? 'Salvando…' : 'Salvo'}</span>
    </span>
  );
}
