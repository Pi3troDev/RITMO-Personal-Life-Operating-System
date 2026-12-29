import type { InsightPattern, InsightPending } from '@ritmo/shared';
import { ChartNoAxesColumn } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { ProgressBar } from '@/components/shared/progress';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useInsights } from './api';

const linkClass =
  'inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4';

/** Barras deitadas: cabem no celular e cada valor está escrito ao lado. */
function Bars({ points, label }: { points: InsightPattern['chart']; label: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <ul aria-label={label} className="space-y-1.5">
      {points.map((point) => (
        <li key={point.label} className="flex items-center gap-3 text-xs">
          <span className="w-36 shrink-0 truncate text-muted-foreground" title={point.label}>
            {point.label}
          </span>
          <span aria-hidden className="h-2 min-w-0 flex-1">
            <span
              className={cn(
                'block h-full rounded-sm',
                point.value === max ? 'bg-primary' : 'bg-foreground/20',
              )}
              style={{ width: `${(point.value / max) * 100}%` }}
            />
          </span>
          <span className="shrink-0 text-right tabular">{point.display}</span>
        </li>
      ))}
    </ul>
  );
}

function PatternCard({ pattern }: { pattern: InsightPattern }) {
  const id = `insight-${pattern.kind}`;
  return (
    <section aria-labelledby={id} className="surface flex min-w-0 flex-col gap-3 p-4 sm:p-5">
      <h2 id={id} className="text-sm font-semibold">
        {pattern.title}
      </h2>
      <p className="text-base break-words">{pattern.statement}</p>
      {pattern.details.map((detail) => (
        <p key={detail} className="text-sm break-words text-muted-foreground">
          {detail}
        </p>
      ))}
      {pattern.chart.length > 0 ? <Bars points={pattern.chart} label={pattern.title} /> : null}
      <div className="mt-auto">
        <p className="text-xs text-muted-foreground">{pattern.sample}</p>
        <Link to={pattern.link} className={linkClass}>
          Ver registros<span className="sr-only">: {pattern.title}</span>
        </Link>
      </div>
    </section>
  );
}

function PendingList({ items }: { items: InsightPending[] }) {
  return (
    <section aria-labelledby="pending-title" className="surface p-4 sm:p-5">
      <h2 id="pending-title" className="text-sm font-semibold">
        O que ainda falta registrar
      </h2>
      <ul className="mt-2 divide-y">
        {items.map((item) => (
          <li key={item.kind} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-medium">{item.title}</h3>
              <span className="shrink-0 text-xs tabular text-muted-foreground">
                {item.have} de {item.need}
              </span>
            </div>
            <ProgressBar
              className="mt-2"
              value={(item.have / item.need) * 100}
              label={`Amostra de ${item.title}`}
            />
            <p className="mt-2 text-sm text-muted-foreground">{item.hint}</p>
            <Link to={item.link} className={linkClass}>
              Registrar<span className="sr-only">: {item.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InsightsPage() {
  const insights = useInsights();
  const data = insights.data;

  return (
    <>
      <PageHeader title="Insights" description="Padrões calculados a partir dos seus próprios dados." />
      {insights.isPending ? (
        <div className="grid gap-5 lg:grid-cols-2" aria-busy aria-label="Carregando">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
      ) : null}
      {insights.isError ? (
        <ErrorState error={insights.error} onRetry={() => void insights.refetch()} />
      ) : null}
      {data ? (
        <div className="space-y-5">
          {data.patterns.length === 0 ? (
            <EmptyState
              icon={ChartNoAxesColumn}
              title="Ainda não há registros suficientes"
              description="Um padrão só aparece com uma amostra mínima. Veja abaixo quanto falta para cada um."
            />
          ) : (
            <>
              <p className="max-w-xl text-sm text-muted-foreground">
                São contagens do que você registrou. Quando duas coisas aparecem juntas, é uma
                coincidência observada, não uma causa.
              </p>
              <div className="grid gap-5 lg:grid-cols-2">
                {data.patterns.map((pattern) => (
                  <PatternCard key={pattern.kind} pattern={pattern} />
                ))}
              </div>
            </>
          )}
          {data.pending.length > 0 ? <PendingList items={data.pending} /> : null}
        </div>
      ) : null}
    </>
  );
}
