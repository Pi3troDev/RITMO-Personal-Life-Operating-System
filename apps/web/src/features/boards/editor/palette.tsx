import { DEV_BOARD_NODE_TYPES, type DevBoardNodeType } from '@ritmo/shared';
import {
  AppWindow,
  Circle,
  Cloud,
  Database,
  Diamond,
  Rows3,
  Smartphone,
  Square,
  SquareMousePointer,
  StickyNote,
  TextCursorInput,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { NODE_KINDS } from '../convert';

export const DRAG_TYPE = 'application/ritmo-board-node';

const ICONS: Record<DevBoardNodeType, LucideIcon> = {
  box: Square,
  diamond: Diamond,
  circle: Circle,
  database: Database,
  queue: Rows3,
  cloud: Cloud,
  note: StickyNote,
  text: Type,
  'frame-phone': Smartphone,
  'frame-browser': AppWindow,
  button: SquareMousePointer,
  input: TextCursorInput,
};

/** Clique adiciona no meio da tela; no computador também dá para arrastar até o lugar. */
export function Palette({ onAdd }: { onAdd: (type: DevBoardNodeType) => void }) {
  return (
    <div
      role="toolbar"
      aria-label="Elementos"
      className="scrollbar-thin flex shrink-0 gap-1 overflow-x-auto border-t bg-card p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:w-52 md:flex-col md:overflow-y-auto md:border-t-0 md:border-r"
    >
      {DEV_BOARD_NODE_TYPES.map((type) => {
        const Icon = ICONS[type];
        return (
          <button
            key={type}
            type="button"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(DRAG_TYPE, type);
              event.dataTransfer.effectAllowed = 'copy';
            }}
            onClick={() => onAdd(type)}
            className="flex min-h-11 shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-2xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60 max-md:min-w-20 md:min-h-9 md:flex-row md:justify-start md:gap-2 md:text-sm"
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="whitespace-nowrap">{NODE_KINDS[type].label}</span>
          </button>
        );
      })}
    </div>
  );
}
