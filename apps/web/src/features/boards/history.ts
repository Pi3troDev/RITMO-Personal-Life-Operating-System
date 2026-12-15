/** Desfazer e refazer: fotografias do documento. Funções puras. */
import type { DevBoardDocument } from '@ritmo/shared';
import { sameDocument } from './convert';

export const HISTORY_LIMIT = 100;

export interface History {
  past: DevBoardDocument[];
  present: DevBoardDocument;
  future: DevBoardDocument[];
}

export function createHistory(present: DevBoardDocument): History {
  return { past: [], present, future: [] };
}

/** Guarda um novo estado. Sem mudança, devolve o mesmo histórico (e mantém o "refazer"). */
export function record(history: History, next: DevBoardDocument): History {
  if (sameDocument(history.present, next)) return history;
  return {
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
  };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redo(history: History): History {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future };
}
