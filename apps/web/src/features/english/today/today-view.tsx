import type { CSSProperties } from 'react';
import type { EnglishSettings, EnglishSummary } from '@ritmo/shared';
import { CalendarCheck, Flame, Layers, Languages, PenLine } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { greeting } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { paletteTone } from '@/components/shared/palette';
import { useClassEvents } from '../classes/use-class-events';
import { hasAnyActivity, splitClasses } from '../logic';
import { ActivityMap } from './activity-map';
import { Journey } from './journey';
import { NextClassCard } from './next-class-card';
import { WeekBars } from './week-bars';
import { useNow } from '@/lib/use-now';

function streakLabel(streak: number, activeToday: boolean) {
  if (streak === 0) return 'Comece uma sequência';
  const days = `${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}`;
  return activeToday ? days : `${days} · pratique hoje para continuar`;
}

/** O botão grande do painel: leva para a sessão de revisão, ou ensina o que fazer sem cartões. */
function ReviewCall({ cards }: { cards: EnglishSummary['cards'] }) {
  if (cards.total === 0) {
    return (
      <Button asChild size="lg" variant="outline" className="h-auto min-h-14 w-full justify-center py-3 text-base sm:w-auto">
        <Link to="/ingles?aba=vocabulario">
          <Layers aria-hidden /> Criar o primeiro cartão
        </Link>
      </Button>
    );
  }
  if (cards.dueToday === 0) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground">
          Nenhum cartão para revisar agora. Boa! Os próximos voltam sozinhos.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/ingles?aba=vocabulario">Ver vocabulário</Link>
        </Button>
      </div>
    );
  }
  const label = `Revisar ${cards.dueToday} ${cards.dueToday === 1 ? 'cartão' : 'cartões'}`;
  return (
    <Button asChild size="lg" className="h-auto min-h-14 w-full justify-center py-3 text-lg sm:w-auto sm:px-8">
      <Link to="/ingles?aba=revisar">
        <Layers aria-hidden /> {label}
      </Link>
    </Button>
  );
}

/** Quando ainda não há nada, ensina os três primeiros passos em vez de mostrar zeros. */
function Welcome() {
  const steps = [
    { icon: Layers, text: 'Guarde palavras e frases como cartões e revise um pouco por dia.', to: '/ingles?aba=vocabulario', action: 'Criar cartões' },
    { icon: PenLine, text: 'Registre os minutos de escuta, leitura, fala e escrita.', to: '/ingles?aba=pratica', action: 'Registrar prática' },
    { icon: CalendarCheck, text: 'Dê “inglês” ao nome das aulas no Google Calendar para vê-las aqui.', to: '/ingles?aba=aulas', action: 'Ver aulas' },
  ];
  return (
    <section aria-labelledby="english-welcome-title" className="surface p-5 sm:p-6">
      <Languages className="size-7 text-primary" aria-hidden />
      <h2 id="english-welcome-title" className="mt-3 text-lg font-semibold">
        Por onde começar
      </h2>
      <ol className="mt-3 grid gap-3 md:grid-cols-3">
        {steps.map(({ icon: Icon, text, to, action }, index) => (
          <li key={to} className="flex flex-col gap-2 rounded-xl border p-3">
            <p className="flex items-start gap-2 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {index + 1}
              </span>
              <span>{text}</span>
            </p>
            <Button asChild variant="outline" size="sm" className="mt-auto self-start">
              <Link to={to}>
                <Icon aria-hidden /> {action}
              </Link>
            </Button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function TodayView({
  summary,
  settings,
}: {
  summary: EnglishSummary;
  settings: EnglishSettings;
}) {
  const now = useNow(30_000);
  const { agenda, events, googleConnected } = useClassEvents(summary.date, settings);
  const next = splitClasses(events, [], now).upcoming[0];
  const activeToday = summary.today.minutes > 0 || summary.today.reviews > 0;

  return (
    <div className="space-y-5">
      {!hasAnyActivity(summary) ? <Welcome /> : null}

      <section
        aria-label="Resumo de hoje"
        className="surface flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6"
        style={paletteTone('pink')}
      >
        <div className="min-w-[14rem] flex-1">
          <p className="eyebrow">{greeting(now)}!</p>
          <p className="text-2xl font-semibold leading-tight">Vamos praticar um pouco de inglês?</p>
          <p className="mt-1 text-sm text-muted-foreground tabular">
            Hoje: {summary.today.minutes > 0 ? formatDuration(summary.today.minutes) : 'nenhum minuto ainda'}
            {' · '}
            {summary.today.reviews} {summary.today.reviews === 1 ? 'revisão' : 'revisões'}
          </p>
        </div>
        <p className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm font-medium">
          <Flame className="size-4 text-muted-foreground" aria-hidden />
          {streakLabel(summary.streak, activeToday)}
        </p>
        <div className="w-full">
          <ReviewCall cards={summary.cards} />
        </div>
      </section>

      <NextClassCard
        next={next}
        loading={agenda.isPending}
        failed={agenda.isError}
        connected={googleConnected}
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <WeekBars week={summary.week} />
        <Journey settings={settings} today={summary.date} />
      </div>

      <section aria-labelledby="english-map-title" className="surface p-4 sm:p-5" style={{ '--tone': 'var(--primary)' } as CSSProperties}>
        <h2 id="english-map-title" className="mb-3 text-sm font-semibold">
          Seus últimos {summary.days.length} dias
        </h2>
        <ActivityMap days={summary.days} />
      </section>
    </div>
  );
}
