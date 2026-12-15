/** Gera uma imagem PNG do desenho inteiro (e não só do que está na tela). */
import type { DevBoardNode } from '@ritmo/shared';
import { documentBounds } from '../convert';

const PADDING = 40;
const MAX_SIDE = 4096;

/** Tamanho da imagem e o deslocamento que põe o desenho dentro dela. */
export function exportFrame(nodes: DevBoardNode[]) {
  const bounds = documentBounds(nodes);
  const width = bounds.width + PADDING * 2;
  const height = bounds.height + PADDING * 2;
  // Desenhos enormes encolhem, para o navegador conseguir criar a imagem.
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return {
    width: Math.ceil(width * scale),
    height: Math.ceil(height * scale),
    transform: `translate(${(PADDING - bounds.x) * scale}px, ${(PADDING - bounds.y) * scale}px) scale(${scale})`,
  };
}

export function fileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug || 'quadro'}.png`;
}

export async function exportPng(viewport: HTMLElement, nodes: DevBoardNode[], name: string, background: string) {
  const { toPng } = await import('html-to-image');
  const { width, height, transform } = exportFrame(nodes);
  const url = await toPng(viewport, {
    width,
    height,
    backgroundColor: background,
    pixelRatio: Math.min(2, MAX_SIDE / Math.max(width, height)),
    style: { width: `${width}px`, height: `${height}px`, transform },
    // Pontos de ligação e alças não fazem parte do desenho.
    filter: (element) =>
      !(element instanceof Element) ||
      !(element.classList.contains('react-flow__handle') || element.classList.contains('react-flow__resize-control')),
  });
  const link = document.createElement('a');
  link.download = fileName(name);
  link.href = url;
  link.click();
}
