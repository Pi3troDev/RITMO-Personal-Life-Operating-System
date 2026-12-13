import type { ShortcutColor } from '@ritmo/shared';
import type { CSSProperties } from 'react';

/** Cada cor é um token do tema, então o tom se ajusta sozinho ao claro e ao escuro. */
export const SHORTCUT_TONES: Record<ShortcutColor, { label: string; value: string }> = {
  jade: { label: 'Jade', value: 'var(--primary)' },
  violet: { label: 'Violeta', value: 'var(--violet)' },
  sky: { label: 'Azul', value: 'var(--sky)' },
  coral: { label: 'Coral', value: 'var(--coral)' },
  amber: { label: 'Âmbar', value: 'var(--amber)' },
  green: { label: 'Verde', value: 'var(--area-leitura)' },
  pink: { label: 'Rosa', value: 'var(--area-ingles)' },
  gray: { label: 'Cinza', value: 'var(--area-outros)' },
};

export function shortcutTone(color: ShortcutColor): CSSProperties {
  return { '--tone': SHORTCUT_TONES[color].value } as CSSProperties;
}

/** "https://mail.google.com/x" → "mail.google.com". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
