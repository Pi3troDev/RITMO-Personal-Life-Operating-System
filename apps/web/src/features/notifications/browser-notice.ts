/**
 * Aviso do navegador (Notification API), só com o app aberto e só depois de a pessoa ativar neste
 * aparelho. O texto é sempre genérico: nada de saúde, fé ou dinheiro aparece fora do app, porque a
 * janela do sistema pode ser lida por quem estiver por perto.
 */
import type { Notification as Notice } from '@ritmo/shared';
import { useEffect, useRef } from 'react';

const STORAGE_KEY = 'ritmo:browser-notices';

export const browserNoticeSupported = () => typeof window !== 'undefined' && 'Notification' in window;

export function browserNoticeEnabled(): boolean {
  try {
    return (
      browserNoticeSupported() &&
      Notification.permission === 'granted' &&
      localStorage.getItem(STORAGE_KEY) === '1'
    );
  } catch {
    return false;
  }
}

/** Liga (pedindo a permissão do navegador) ou desliga. Devolve como ficou. */
export async function setBrowserNotice(on: boolean): Promise<boolean> {
  try {
    if (on && (await Notification.requestPermission()) === 'granted') {
      localStorage.setItem(STORAGE_KEY, '1');
      return true;
    }
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* sem armazenamento ou sem permissão: fica desligado */
  }
  return false;
}

export function browserNoticeText(count: number): string {
  return count === 1 ? 'Você tem 1 aviso novo.' : `Você tem ${count} avisos novos.`;
}

/** Avisa quando surge um aviso não lido que ainda não tinha aparecido desde que o app abriu. */
export function useBrowserNotice(items: Notice[] | undefined) {
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!items) return;
    const known = seen.current;
    seen.current = new Set([...(known ?? []), ...items.map((item) => item.key)]);
    // A primeira lista é o ponto de partida: quem acabou de abrir o app já está olhando para ele.
    if (!known) return;
    const fresh = items.filter((item) => !item.read && !known.has(item.key)).length;
    if (fresh === 0 || !browserNoticeEnabled()) return;
    try {
      new Notification('RITMO', { body: browserNoticeText(fresh), tag: 'ritmo-avisos' });
    } catch {
      /* alguns navegadores de celular só permitem avisos com service worker */
    }
  }, [items]);
}
