import { BookText, CalendarCheck, Layers, PenLine, Sparkles } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { toDateKey } from '@/lib/dates';
import { useNow } from '@/lib/use-now';
import { useEnglishSettings, useEnglishSummary } from './api';
import { ClassesView } from './classes/classes-view';
import { EnglishTabs, type EnglishTab } from './english-tabs';
import { PracticeView } from './practice/practice-view';
import { TodayView } from './today/today-view';

// As telas dos cartões são de outra parte do módulo e só baixam quando a aba abre.
const ReviewView = lazy(() =>
  import('./cards/review-view').then((m) => ({ default: m.ReviewView })),
);
const CardsView = lazy(() => import('./cards/cards-view').then((m) => ({ default: m.CardsView })));

type Tab = 'hoje' | 'revisar' | 'vocabulario' | 'aulas' | 'pratica';

function tabs(dueToday: number | undefined): EnglishTab<Tab>[] {
  return [
    { value: 'hoje', label: 'Hoje', hint: 'Seu painel', icon: Sparkles, tone: 'var(--primary)', to: '/ingles' },
    {
      value: 'revisar',
      label: 'Revisar',
      hint: dueToday === undefined ? 'Cartões do dia' : `${dueToday} para hoje`,
      icon: Layers,
      tone: 'var(--violet)',
      to: '/ingles?aba=revisar',
    },
    { value: 'vocabulario', label: 'Vocabulário', hint: 'Palavras e frases', icon: BookText, tone: 'var(--sky)', to: '/ingles?aba=vocabulario' },
    { value: 'aulas', label: 'Aulas', hint: 'Da sua agenda', icon: CalendarCheck, tone: 'var(--amber)', to: '/ingles?aba=aulas' },
    { value: 'pratica', label: 'Prática', hint: 'Minutos e diário', icon: PenLine, tone: 'var(--coral)', to: '/ingles?aba=pratica' },
  ];
}

export function EnglishPage() {
  // Atualiza o dia sozinho se a tela ficar aberta depois da meia-noite.
  const today = toDateKey(useNow());
  const [params] = useSearchParams();
  const summary = useEnglishSummary(today);
  const settings = useEnglishSettings();
  const list = tabs(summary.data?.cards.dueToday);
  const tab = list.find((t) => t.value === params.get('aba'))?.value ?? 'hoje';

  // Só o painel e as aulas dependem do resumo e das configurações.
  const needsData = tab === 'hoje' || tab === 'aulas';
  const failed = [summary, settings].find((q) => q.isError);

  let content;
  if (tab === 'revisar' || tab === 'vocabulario') {
    content = (
      <Suspense fallback={<RowsSkeleton rows={4} />}>
        {tab === 'revisar' ? <ReviewView /> : <CardsView />}
      </Suspense>
    );
  } else if (tab === 'pratica') {
    content = <PracticeView today={today} />;
  } else if (needsData && failed) {
    content = <ErrorState error={failed.error} onRetry={() => [summary, settings].forEach((q) => void q.refetch())} />;
  } else if (needsData && (!summary.data || !settings.data)) {
    content = <RowsSkeleton rows={4} />;
  } else if (tab === 'aulas') {
    content = <ClassesView settings={settings.data!} today={today} />;
  } else {
    content = <TodayView summary={summary.data!} settings={settings.data!} />;
  }

  return (
    <>
      <PageHeader
        title="Inglês"
        description="Cartões para revisar, aulas da sua agenda e prática de escuta, leitura, fala e escrita."
      />
      <div className="mb-6">
        <EnglishTabs tabs={list} current={tab} />
      </div>
      {content}
    </>
  );
}
