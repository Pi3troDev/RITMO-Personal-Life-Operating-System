import type { DayItem } from '@ritmo/shared';
import { ArrowUpToLine, History } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/http';
import { useBringToDay } from './api';

/** O que passou do prazo, sem cobrança: a pessoa decide o que volta para hoje. */
export function OverdueCard({ date, items }: { date: string; items: DayItem[] }) {
  const bring = useBringToDay(date);
  if (items.length === 0) return null;

  function move(ids: string[]) {
    bring.mutate(ids, { onError: (e) => toast.error(errorMessage(e)) });
  }

  return (
    <section
      aria-labelledby="overdue-title"
      className="surface p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="overdue-title" className="flex items-center gap-2 text-sm font-semibold">
          <History className="size-4 text-warning" aria-hidden />
          Ficaram para trás
          <span className="text-xs font-normal text-muted-foreground tabular">{items.length}</span>
        </h2>
        <Button variant="ghost" size="sm" disabled={bring.isPending} onClick={() => move(items.map((i) => i.refId))}>
          Trazer todas
        </Button>
      </div>
      <ul className="mt-2 space-y-1">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{item.title}</span>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              disabled={bring.isPending}
              onClick={() => move([item.refId])}
              aria-label={`Trazer para hoje: ${item.title}`}
            >
              <ArrowUpToLine className="size-3.5" aria-hidden />
              Para hoje
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
