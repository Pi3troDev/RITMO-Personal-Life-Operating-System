/** Seta "flutuante": encosta no lado de cada elemento virado para o outro. */
import { DEV_BOARD_LIMITS } from '@ritmo/shared';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  Position,
  useEdgesStore,
  useInternalNode,
  type EdgeProps,
  type InternalNode,
} from '@xyflow/react';
import { memo } from 'react';
import { useEditor } from './context';
import { anchors, arrowHead, type Rect } from './geometry';
import { LabelInput } from './label-input';
import type { FlowEdge, FlowNode } from './state';

const POSITION = { top: Position.Top, right: Position.Right, bottom: Position.Bottom, left: Position.Left };

function rectOf(node: InternalNode<FlowNode>): Rect {
  return {
    ...node.internals.positionAbsolute,
    width: node.measured.width ?? node.width ?? 0,
    height: node.measured.height ?? node.height ?? 0,
  };
}

function EdgeView({ id, source, target, data, selected }: EdgeProps<FlowEdge>) {
  const { editable, editingId, startEditing, commitEdgeLabel, stopEditing, select } = useEditor();
  const from = useInternalNode<FlowNode>(source);
  const to = useInternalNode<FlowNode>(target);
  // Ida e volta entre os mesmos dois elementos: afasta uma da outra.
  const twoWay = useEdgesStore((s) => s.edges.some((e) => e.source === target && e.target === source));
  if (!from || !to) return null;

  const [start, end] = anchors(rectOf(from), rectOf(to), twoWay ? (source < target ? -12 : 12) : 0);
  const [path, labelX, labelY] = getBezierPath({
    sourceX: start.x,
    sourceY: start.y,
    sourcePosition: POSITION[start.side],
    targetX: end.x,
    targetY: end.y,
    targetPosition: POSITION[end.side],
  });
  const color = selected ? 'var(--primary)' : 'var(--muted-foreground)';
  const editing = editingId === id;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        interactionWidth={24}
        style={{ stroke: color, strokeWidth: selected ? 2.5 : 1.75, strokeDasharray: data?.dashed ? '7 5' : undefined }}
      />
      <path d={arrowHead(end)} style={{ fill: color }} />
      {editing || data?.label ? (
        <EdgeLabelRenderer>
          <div
            className="board-edge-label nodrag nopan"
            data-selected={selected || undefined}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {editing ? (
              <LabelInput
                value={data?.label ?? ''}
                label="Texto da seta"
                maxLength={DEV_BOARD_LIMITS.edgeLabel}
                onCommit={(label) => commitEdgeLabel(id, label)}
                onCancel={stopEditing}
              />
            ) : (
              <button
                type="button"
                onClick={() => select([], [id])}
                onDoubleClick={() => editable && startEditing(id)}
              >
                {data?.label}
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}

export const BoardEdgeView = memo(EdgeView);
