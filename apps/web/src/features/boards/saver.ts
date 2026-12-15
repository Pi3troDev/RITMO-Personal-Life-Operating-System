/**
 * Salvamento automático do quadro, sem React: espera a pessoa parar, manda um pedido por vez,
 * acompanha a versão devolvida e para quando outra aba salvou antes (409).
 */
import type { DevBoardDocument } from '@ritmo/shared';
import { ApiError } from '@/lib/api-error';

export interface SaverPayload {
  name: string;
  document: DevBoardDocument;
  version: number;
}

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error' | 'conflict';

export interface SaverState {
  status: SaveStatus;
  error: unknown;
}

export interface SaverOptions {
  initial: SaverPayload;
  save: (payload: SaverPayload) => Promise<{ version: number }>;
  onChange: (state: SaverState) => void;
  delay?: number;
}

type Draft = Pick<SaverPayload, 'name' | 'document'>;

const key = (draft: Draft) => JSON.stringify([draft.name, draft.document]);

export function createSaver({ initial, save, onChange, delay = 900 }: SaverOptions) {
  let version = initial.version;
  let savedKey = key(initial);
  let draft: Draft = { name: initial.name, document: initial.document };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let state: SaverState = { status: 'saved', error: null };

  function set(status: SaveStatus, error: unknown = null) {
    if (state.status === status && state.error === error) return;
    state = { status, error };
    onChange(state);
  }

  const dirty = () => key(draft) !== savedKey;

  function cancelTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  async function drain() {
    while (dirty() && state.status !== 'conflict') {
      const sent = draft;
      set('saving');
      try {
        const result = await save({ ...sent, version });
        version = result.version;
        savedKey = key(sent);
      } catch (error) {
        set(error instanceof ApiError && error.status === 409 ? 'conflict' : 'error', error);
        return;
      }
      if (timer !== undefined) {
        set('pending');
        return;
      }
    }
    if (state.status !== 'conflict') set('saved');
  }

  /** Salva agora o que estiver pendente. */
  function flush(): Promise<void> {
    cancelTimer();
    if (running) {
      // Um pedido por vez: o que mudou nesse meio tempo vai depois dele.
      return running.then(() => (dirty() && state.status === 'pending' ? flush() : undefined));
    }
    running = drain().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    update(next: Draft) {
      draft = next;
      if (state.status === 'conflict') return;
      cancelTimer();
      if (!dirty()) {
        if (!running) set('saved');
        return;
      }
      if (!running) set('pending');
      timer = setTimeout(() => void flush(), delay);
    },
    flush,
    /** Depois de um conflito: grava o que está na tela por cima da versão do servidor. */
    overwrite(serverVersion: number) {
      version = serverVersion;
      savedKey = '';
      set('pending');
      return flush();
    },
    isDirty: () => dirty(),
    getState: () => state,
  };
}

export type Saver = ReturnType<typeof createSaver>;
