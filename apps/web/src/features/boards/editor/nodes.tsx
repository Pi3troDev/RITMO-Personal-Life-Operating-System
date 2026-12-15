/** O desenho de cada tipo de elemento. O texto é sempre texto do React, nunca HTML. */
import { DEV_BOARD_LIMITS, type DevBoardNodeType, type PaletteColor } from '@ritmo/shared';
import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react';
import { memo, type CSSProperties, type ReactNode } from 'react';
import { PALETTE, paletteTone } from '@/components/shared/palette';
import { useEditor } from './context';
import { LabelInput } from './label-input';
import type { FlowNode } from './state';

/**
 * As cores vão no próprio elemento e só com variáveis do tema: na exportação para PNG, o que o CSS
 * pinta dentro de um SVG (e as variáveis do elemento) se perde, e a forma sairia preta.
 */
function paint(color: PaletteColor) {
  const tone = PALETTE[color].value;
  const line: CSSProperties = {
    fill: 'none',
    stroke: tone,
    strokeWidth: 1.75,
    vectorEffect: 'non-scaling-stroke',
  };
  const filled: CSSProperties = { ...line, fill: `color-mix(in oklab, ${tone} 14%, var(--card))` };
  return { line, filled };
}

/** Contorno desenhado em um quadrado 100×100 esticado; o traço não engrossa junto. */
function Outline({ children }: { children: ReactNode }) {
  return (
    <svg className="board-outline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      {children}
    </svg>
  );
}

function Shape({ kind, color }: { kind: DevBoardNodeType; color: PaletteColor }) {
  const { line, filled } = paint(color);
  switch (kind) {
    case 'diamond':
      return (
        <Outline>
          <polygon style={filled} points="50,1 99,50 50,99 1,50" />
        </Outline>
      );
    case 'circle':
      return (
        <Outline>
          <ellipse style={filled} cx="50" cy="50" rx="49" ry="49" />
        </Outline>
      );
    case 'database':
      return (
        <Outline>
          <path style={filled} d="M2 14 C2 -2 98 -2 98 14 L98 86 C98 102 2 102 2 86 Z" />
          <path style={line} d="M2 14 C2 30 98 30 98 14" />
        </Outline>
      );
    case 'queue':
      return (
        <Outline>
          <rect style={filled} x="1" y="1" width="98" height="98" rx="6" />
          {/* As mensagens esperando na fila. */}
          <path style={line} d="M70 1V99 M80 1V99 M90 1V99" />
        </Outline>
      );
    case 'cloud':
      return (
        <Outline>
          <path style={filled} d="M24 94 C4 94 1 80 1 68 C1 54 10 46 20 46 C18 22 34 8 48 8 C62 8 70 18 73 30 C88 26 99 44 96 58 C101 66 99 94 76 94 Z" />
        </Outline>
      );
    case 'frame-phone':
      return <span className="board-phone-notch" aria-hidden />;
    case 'frame-browser':
      return (
        <span className="board-browser-bar" aria-hidden>
          <i />
          <i />
          <i />
          <b />
        </span>
      );
    default:
      return null;
  }
}

const HANDLES = [
  { id: 't', position: Position.Top },
  { id: 'r', position: Position.Right },
  { id: 'b', position: Position.Bottom },
  { id: 'l', position: Position.Left },
];

function NodeView({ id, data, selected }: NodeProps<FlowNode>) {
  const { editable, editingId, commitNodeLabel, stopEditing } = useEditor();
  const editing = editingId === id;

  return (
    <div className={`board-node board-node-${data.kind}`} style={paletteTone(data.color)}>
      <NodeResizer isVisible={editable && selected} minWidth={40} minHeight={24} maxWidth={4000} maxHeight={4000} />
      <Shape kind={data.kind} color={data.color} />
      <div className="board-node-content">
        {editing ? (
          <LabelInput
            value={data.label}
            label="Texto do elemento"
            maxLength={DEV_BOARD_LIMITS.nodeLabel}
            onCommit={(label) => commitNodeLabel(id, label)}
            onCancel={stopEditing}
          />
        ) : (
          <span className="board-node-label">{data.label}</span>
        )}
      </div>
      {HANDLES.map((handle) => (
        <Handle key={handle.id} id={handle.id} type="source" position={handle.position} isConnectable={editable} />
      ))}
    </div>
  );
}

export const BoardNodeView = memo(NodeView);
