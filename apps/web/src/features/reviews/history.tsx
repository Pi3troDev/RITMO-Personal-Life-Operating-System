import type { ReviewType } from '@ritmo/shared';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { useReviewHistory } from './api';
import { periodLabel } from './labels';

export function ReviewHistory({
  type,
  openPeriod,
  onOpen,
}: {
  type: ReviewType;
  openPeriod: string | undefined;
  onOpen: (periodStart: string) => void;
}) {
  const history = useReviewHistory(type);
  const items = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section aria-labelledby="history-title" className="surface p-4 sm:p-5">
      <h2 id="history-title" className="text-sm font-semibold">
        Histórico
      </h2>
      {history.isError ? <ErrorState error={history.error} onRetry={() => void history.refetch()} /> : null}
      {history.data && items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">As revisões que você salvar aparecem aqui.</p>
      ) : null}
      <ul className="mt-2 space-y-1">
        {items.map((review) => (
          <li key={review.id}>
            <button
              type="button"
              onClick={() => onOpen(review.periodStart)}
              aria-current={review.periodStart === openPeriod ? 'true' : undefined}
              className="w-full min-w-0 rounded-lg px-2 py-2 text-left hover:bg-accent aria-current:bg-accent"
            >
              <span className="block text-sm font-medium">
                {periodLabel(type, review.periodStart, review.periodEnd)}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {review.completedAt ? 'Concluída' : 'Rascunho'}
                {review.nextFocus ? ` · ${review.nextFocus}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {history.hasNextPage ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          disabled={history.isFetchingNextPage}
          onClick={() => void history.fetchNextPage()}
        >
          Ver mais antigas
        </Button>
      ) : null}
    </section>
  );
}
