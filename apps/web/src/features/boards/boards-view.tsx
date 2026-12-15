/**
 * Quadros de fluxos e telas (Dev Space, aba "quadros"). Mostra a lista e, com `?quadro=<id>`, abre o
 * editor, carregado só nessa hora.
 */
import { Component, lazy, Suspense, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { BoardList } from './board-list';
import { EditorFrame } from './editor-frame';

const BoardEditor = lazy(() => import('./editor/board-editor'));

/** Se o pedaço do editor não baixar (sem rede, versão nova publicada), avisa em vez de sumir tudo. */
class EditorBoundary extends Component<{ children: ReactNode; onClose: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <EditorFrame onClose={this.props.onClose}>
        <p role="alert" className="max-w-sm text-center text-sm">
          Não foi possível abrir o editor. Recarregue a página e tente de novo.
        </p>
        <Button onClick={() => window.location.reload()}>Recarregar</Button>
      </EditorFrame>
    );
  }
}

export function BoardsView() {
  const [params, setParams] = useSearchParams();
  const openId = params.get('quadro');

  function open(id: string | null) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (id) next.set('quadro', id);
        else next.delete('quadro');
        return next;
      },
      { replace: !id },
    );
  }

  return (
    <>
      <BoardList onOpen={open} />
      {openId ? (
        <EditorBoundary key={openId} onClose={() => open(null)}>
          <Suspense
            fallback={
              <EditorFrame onClose={() => open(null)}>
                <p role="status" className="text-sm text-muted-foreground">
                  Abrindo o editor…
                </p>
              </EditorFrame>
            }
          >
            <BoardEditor boardId={openId} onClose={() => open(null)} />
          </Suspense>
        </EditorBoundary>
      ) : null}
    </>
  );
}
