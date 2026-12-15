import type { PaletteColor } from '@ritmo/shared';
import { ArrowLeftRight, Copy, Spline, Trash2, Type } from 'lucide-react';
import { useId } from 'react';
import { ColorPicker } from '@/components/shared/color-picker';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { FlowEdge, FlowNode } from './state';

interface SelectionBarProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  onColor: (color: PaletteColor) => void;
  onEditText: (id: string) => void;
  onLink: () => void;
  onDashed: (dashed: boolean) => void;
  onReverse: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

const TOUCH = 'max-md:size-11';

/** Ações do que está selecionado. */
export function SelectionBar({ nodes, edges, ...on }: SelectionBarProps) {
  const dashedId = useId();
  const selected = [...nodes, ...edges];
  const only = selected.length === 1 ? selected[0] : undefined;
  return (
    <div
      role="toolbar"
      aria-label="Seleção"
      className="flex w-max max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-2 rounded-xl border bg-popover px-2.5 py-1.5 shadow-md"
    >
      {nodes[0] ? <ColorPicker small value={nodes[0].data.color} onChange={on.onColor} /> : null}
      {only ? (
        <Button
          variant="ghost"
          size="icon"
          className={TOUCH}
          aria-label="Editar texto"
          title="Editar texto (F2)"
          onClick={() => on.onEditText(only.id)}
        >
          <Type aria-hidden />
        </Button>
      ) : null}
      {nodes.length > 1 ? (
        <Button
          variant="ghost"
          className="max-md:min-h-11"
          title="Ligar na ordem escolhida (L)"
          onClick={on.onLink}
        >
          <Spline aria-hidden /> Ligar
        </Button>
      ) : null}
      {nodes.length === 0 && edges[0] ? (
        <>
          <span className="flex items-center gap-1.5 text-xs">
            <Switch id={dashedId} checked={!!edges[0].data?.dashed} onCheckedChange={on.onDashed} />
            <label htmlFor={dashedId}>Tracejada</label>
          </span>
          <Button
            variant="ghost"
            size="icon"
            className={TOUCH}
            aria-label="Inverter o sentido"
            title="Inverter o sentido"
            onClick={on.onReverse}
          >
            <ArrowLeftRight aria-hidden />
          </Button>
        </>
      ) : null}
      {nodes.length > 0 ? (
        <Button
          variant="ghost"
          size="icon"
          className={TOUCH}
          aria-label="Duplicar"
          title="Duplicar (Ctrl+D)"
          onClick={on.onDuplicate}
        >
          <Copy aria-hidden />
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        className={`${TOUCH} text-destructive`}
        aria-label="Apagar"
        title="Apagar (Delete)"
        onClick={on.onRemove}
      >
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}
