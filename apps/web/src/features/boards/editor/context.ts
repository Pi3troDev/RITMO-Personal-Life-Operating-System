import { createContext, useContext } from 'react';

export interface EditorContextValue {
  /** Falso no modo "ver". */
  editable: boolean;
  /** Elemento ou seta cujo texto está sendo editado. */
  editingId: string | null;
  startEditing: (id: string) => void;
  commitNodeLabel: (id: string, label: string) => void;
  commitEdgeLabel: (id: string, label: string) => void;
  stopEditing: () => void;
  select: (nodes: string[], edges: string[]) => void;
}

export const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditor() {
  const value = useContext(EditorContext);
  if (!value) throw new Error('useEditor fora do editor');
  return value;
}
