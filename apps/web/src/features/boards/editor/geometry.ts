/** Onde as setas encostam: o meio do lado de cada elemento que está virado para o outro. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Side = 'top' | 'right' | 'bottom' | 'left';

export interface Anchor {
  x: number;
  y: number;
  side: Side;
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

function at(rect: Rect, side: Side, offset: number): Anchor {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  switch (side) {
    case 'left':
      return { x: rect.x, y: cy + offset, side };
    case 'right':
      return { x: rect.x + rect.width, y: cy + offset, side };
    case 'top':
      return { x: cx + offset, y: rect.y, side };
    case 'bottom':
      return { x: cx + offset, y: rect.y + rect.height, side };
  }
}

/** `offset` separa as duas setas de um par que vai e volta. */
export function anchors(source: Rect, target: Rect, offset = 0): [Anchor, Anchor] {
  const dx = target.x + target.width / 2 - (source.x + source.width / 2);
  const dy = target.y + target.height / 2 - (source.y + source.height / 2);
  // Vão livre em cada eixo: a seta sai pelo lado onde os dois estão mais afastados.
  const gapX = Math.abs(dx) - (source.width + target.width) / 2;
  const gapY = Math.abs(dy) - (source.height + target.height) / 2;
  const side: Side = gapX > gapY ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'bottom' : 'top';
  return [at(source, side, offset), at(target, OPPOSITE[side], offset)];
}

/** A ponta da seta, um triângulo encostado no alvo e apontando para dentro dele. */
export function arrowHead({ x, y, side }: Anchor, length = 10, half = 5): string {
  const [ox, oy] = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[side] as [number, number];
  const bx = x + ox * length;
  const by = y + oy * length;
  return `M${x},${y} L${bx + oy * half},${by + ox * half} L${bx - oy * half},${by - ox * half} Z`;
}
