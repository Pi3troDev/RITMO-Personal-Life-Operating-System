import { reviewTypeSchema, type ReviewType } from '@ritmo/shared';
import { addDays, subDays } from 'date-fns';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import { Button } from '@/components/ui/button';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { useReview } from './api';
import { ReviewHistory } from './history';
import { periodLabel } from './labels';
import { PeriodNumbers } from './numbers';
import { ReflectionForm, type Drafts } from './reflection-form';

const TABS: ViewTab<ReviewType>[] = [
  { value: 'weekly', label: 'Semana', hint: 'Revisão semanal', icon: CalendarRange, to: '/revisoes' },
  { value: 'monthly', label: 'Mês', hint: 'Revisão mensal', icon: CalendarDays, to: '/revisoes?tipo=monthly' },
];

export function ReviewsPage() {
  const [params, setParams] = useSearchParams();
  const type = reviewTypeSchema.safeParse(params.get('tipo')).data ?? 'weekly';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('data') ?? '') ? params.get('data')! : undefined;
  const review = useReview(type, date);
  const [drafts] = useState<Drafts>(() => new Map());
  const overview = review.data;

  function open(day: string | undefined) {
    setParams({ ...(type === 'monthly' && { tipo: type }), ...(day && { data: day }) });
  }

  return (
    <>
      <PageHeader title="Revisões" description="O que aconteceu no período e o que você quer levar adiante." />
      <div className="space-y-5">
        <ViewTabs label="Tipo de revisão" views={TABS} current={type} />

        {review.isPending ? <RowsSkeleton rows={4} /> : null}
        {review.isError ? (
          <div className="space-y-3">
            <ErrorState error={review.error} onRetry={() => void review.refetch()} />
            <Button variant="outline" onClick={() => open(undefined)}>
              Voltar para hoje
            </Button>
          </div>
        ) : null}

        {overview ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label={type === 'weekly' ? 'Semana anterior' : 'Mês anterior'}
                onClick={() => open(toDateKey(subDays(fromDateKey(overview.periodStart), 1)))}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={type === 'weekly' ? 'Próxima semana' : 'Próximo mês'}
                disabled={overview.periodEnd >= overview.today}
                onClick={() => open(toDateKey(addDays(fromDateKey(overview.periodEnd), 1)))}
              >
                <ChevronRight aria-hidden />
              </Button>
              <p className="min-w-0 text-sm font-semibold" aria-live="polite">
                {periodLabel(type, overview.periodStart, overview.periodEnd)}
              </p>
              {date ? (
                <Button variant="ghost" size="sm" onClick={() => open(undefined)}>
                  Hoje
                </Button>
              ) : null}
            </div>

            {overview.previousFocus ? (
              <section aria-labelledby="focus-title" className="surface p-4 sm:p-5">
                <h2 id="focus-title" className="eyebrow">
                  Foco que você definiu antes
                </h2>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{overview.previousFocus}</p>
              </section>
            ) : null}

            <PeriodNumbers overview={overview} />
          </>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
          {overview ? (
            <ReflectionForm
              // A versão salva entra na chave: um texto mais novo do servidor recomeça o formulário.
              key={`${type}:${overview.periodStart}:${overview.review?.updatedAt ?? ''}`}
              overview={overview}
              drafts={drafts}
            />
          ) : (
            <div />
          )}
          <ReviewHistory type={type} openPeriod={overview?.periodStart} onOpen={open} />
        </div>
      </div>
    </>
  );
}
