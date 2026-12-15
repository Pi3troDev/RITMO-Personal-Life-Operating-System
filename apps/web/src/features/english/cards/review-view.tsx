import {
  CARD_KIND_LABELS,
  REVIEW_GRADE_LABELS,
  REVIEW_GRADES,
  scheduleCard,
  type EnglishCard,
  type ReviewGrade,
} from '@ritmo/shared';
import { CalendarClock, CheckCircle2, Coffee, Layers, RotateCw, Timer } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useCards, useDueCards, useLogPractice, useRefreshEnglish, useReviewCard } from './api';
import { FlipCard } from './flip-card';
import {
  addActive,
  dueLabel,
  durationLabel,
  intervalLabel,
  nextDueDate,
  toMinutes,
} from './logic';
import { SpeakButton } from './speak-button';
import { stopSpeaking } from './speech';

/** Só vira prática de leitura quando a sessão passou de 1 minuto de estudo de verdade. */
const MIN_PRACTICE_MS = 60_000;

const GRADE_STYLE: Record<ReviewGrade, { tone: string; key: string }> = {
  again: { tone: 'var(--coral)', key: '1' },
  hard: { tone: 'var(--amber)', key: '2' },
  good: { tone: 'var(--primary)', key: '3' },
  easy: { tone: 'var(--sky)', key: '4' },
};

interface Entry {
  card: EnglishCard;
  /** Quantas vezes o cartão já entrou na fila: serve de `key` para o cartão voltar virado para a frente. */
  turn: number;
}

type Tally = Record<ReviewGrade, number>;
const EMPTY_TALLY: Tally = { again: 0, hard: 0, good: 0, easy: 0 };

// ---- Nada vencido --------------------------------------------------------------------------------

function NothingDue({ done }: { done?: boolean }) {
  const cards = useCards();
  const today = todayKey();
  const all = cards.data;
  const next = all ? nextDueDate(all, today) : null;
  const onNext = next && all ? all.filter((c) => c.dueOn === next).length : 0;

  let description: string;
  if (!all) description = 'Vendo quando volta o próximo cartão…';
  else if (all.length === 0) {
    description = 'Você ainda não tem cartões. Adicione palavras na aba Vocabulário e volte aqui.';
  } else if (next) {
    description = `O próximo ${onNext === 1 ? 'cartão volta' : `grupo, com ${onNext} cartões, volta`} ${dueLabel(next, today)}.`;
  } else {
    description = 'Todos os seus cartões estão em dia.';
  }

  return (
    <div style={paletteTone('pink')}>
      <EmptyState
        icon={all && all.length === 0 ? Layers : Coffee}
        title={done ? 'Mais nada para revisar hoje' : 'Nada para revisar agora'}
        description={description}
        className="py-16"
        action={
          next ? (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--tone)_16%,transparent)] px-3 py-1 text-xs font-medium">
              <CalendarClock className="size-3.5" aria-hidden />
              Próxima revisão: {dueLabel(next, today)}
            </p>
          ) : undefined
        }
      />
    </div>
  );
}

// ---- Sessão ----------------------------------------------------------------------------------------

function Session({
  cards,
  today,
  onMore,
  loadingMore,
}: {
  cards: EnglishCard[];
  today: string;
  onMore: () => void;
  loadingMore: boolean;
}) {
  const [queue, setQueue] = useState<Entry[]>(() => cards.map((card) => ({ card, turn: 0 })));
  const [flipped, setFlipped] = useState(false);
  const [ended, setEnded] = useState(false);
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const [elapsedMs, setElapsedMs] = useState(0);
  const total = cards.length;

  const review = useReviewCard();
  const log = useLogPractice();
  const refresh = useRefreshEnglish();
  const backRef = useRef<HTMLDivElement>(null);
  // Tempo de estudo: soma dos intervalos entre toques, sem contar pausas longas.
  const clock = useRef({ activeMs: 0, lastAt: 0, logged: false });

  useEffect(() => {
    clock.current.lastAt = Date.now();
    return stopSpeaking;
  }, []);

  // O verso aparece: leva o foco para ele, para o leitor de tela ler a resposta.
  useEffect(() => {
    if (flipped) backRef.current?.focus({ preventScroll: true });
  }, [flipped]);

  const current = queue[0];
  const finished = ended || queue.length === 0;

  function finish(activeMs: number, reviewed: number) {
    setElapsedMs(activeMs);
    void refresh();
    if (activeMs > MIN_PRACTICE_MS && !clock.current.logged) {
      clock.current.logged = true;
      log.mutate(
        {
          date: today,
          skill: 'reading',
          minutes: toMinutes(activeMs),
          note: `Revisão de cartões: ${reviewed} ${reviewed === 1 ? 'avaliação' : 'avaliações'}`,
        },
        { onError: () => toast.error('Não foi possível lançar o tempo na sua prática.') },
      );
    }
  }

  function grade(value: ReviewGrade) {
    if (!current || !flipped) return;
    const now = Date.now();
    clock.current.activeMs = addActive(clock.current.activeMs, clock.current.lastAt, now);
    clock.current.lastAt = now;

    const next = scheduleCard(current.card, value, today);
    const updated: EnglishCard = { ...current.card, ...next, lastReviewedOn: today };
    review.mutate(
      { id: current.card.id, grade: value, date: today },
      {
        onError: (e) => {
          // A nota não chegou ao servidor: o cartão volta ao fim da fila para tentar de novo.
          toast.error(`Não salvamos a nota de “${current.card.term}”. ${errorMessage(e)}`);
          setQueue((q) => [...q, { card: current.card, turn: current.turn + 1 }]);
          setEnded(false);
        },
      },
    );

    const rest = queue.slice(1);
    const after = value === 'again' ? [...rest, { card: updated, turn: current.turn + 1 }] : rest;
    const newTally = { ...tally, [value]: tally[value] + 1 };
    setTally(newTally);
    setQueue(after);
    setFlipped(false);
    if (after.length === 0) {
      finish(
        clock.current.activeMs,
        REVIEW_GRADES.reduce((sum, g) => sum + newTally[g], 0),
      );
    }
  }

  function endNow() {
    const now = Date.now();
    clock.current.activeMs = addActive(clock.current.activeMs, clock.current.lastAt, now);
    clock.current.lastAt = now;
    setEnded(true);
    finish(
      clock.current.activeMs,
      REVIEW_GRADES.reduce((sum, g) => sum + tally[g], 0),
    );
  }

  function flip() {
    if (!flipped) setFlipped(true);
  }

  // Atalhos: espaço (ou Enter) vira; 1 a 4 avaliam.
  useEffect(() => {
    if (finished) return;
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      const onButton = !!target?.closest('button, a');
      if (event.key === ' ' || event.key === 'Enter') {
        // Em um botão, a tecla já faz o clique do próprio botão.
        if (onButton) return;
        event.preventDefault();
        flip();
        return;
      }
      const found = REVIEW_GRADES.find((g) => GRADE_STYLE[g].key === event.key);
      if (found && flipped) {
        event.preventDefault();
        grade(found);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (finished) {
    const reviewed = REVIEW_GRADES.reduce((sum, g) => sum + tally[g], 0);
    const unique = total - new Set(queue.map((e) => e.card.id)).size;
    return (
      <div className="space-y-4" style={paletteTone('pink')}>
        <section
          aria-labelledby="review-done"
          className="tinted space-y-4 p-6 text-center sm:p-8"
          style={{ '--grain': '25%' } as CSSProperties}
        >
          <CheckCircle2 className="mx-auto size-10 text-[var(--primary)]" aria-hidden />
          <div>
            <h2 id="review-done" className="text-xl font-semibold">
              {ended && queue.length > 0 ? 'Sessão encerrada' : 'Sessão concluída'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {reviewed === 0
                ? 'Você não avaliou nenhum cartão desta vez.'
                : `${unique} ${unique === 1 ? 'cartão revisado' : 'cartões revisados'} em ${durationLabel(elapsedMs)}.`}
            </p>
          </div>
          <dl className="mx-auto grid max-w-md grid-cols-2 gap-2 sm:grid-cols-4">
            {REVIEW_GRADES.map((g) => (
              <div
                key={g}
                className="rounded-xl border bg-card/70 p-2"
                style={{ '--tone': GRADE_STYLE[g].tone } as CSSProperties}
              >
                <dt className="text-xs text-muted-foreground">{REVIEW_GRADE_LABELS[g]}</dt>
                <dd className="tabular text-lg font-semibold">{tally[g]}</dd>
              </div>
            ))}
          </dl>
          {log.isSuccess ? (
            <p className="inline-flex items-center gap-1.5 text-sm" role="status">
              <Timer className="size-4" aria-hidden />
              Lançamos {toMinutes(elapsedMs)} min de leitura na sua prática de hoje.
            </p>
          ) : null}
          <div>
            <Button variant="outline" className="max-lg:min-h-11" disabled={loadingMore} onClick={onMore}>
              <RotateCw aria-hidden /> Ver se há mais cartões
            </Button>
          </div>
        </section>
        {queue.length === 0 ? <NothingDue done /> : null}
      </div>
    );
  }

  if (!current) return null;
  const { card } = current;
  const remaining = new Set(queue.map((e) => e.card.id)).size;
  const percent = total === 0 ? 0 : ((total - remaining) / total) * 100;

  return (
    <div className="mx-auto max-w-2xl space-y-4" style={paletteTone('pink')}>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span aria-live="polite">
            {remaining === 1 ? 'Falta 1 cartão' : `Faltam ${remaining} cartões`}
            <span className="text-muted-foreground"> de {total}</span>
          </span>
          <Button variant="ghost" size="sm" className="max-lg:min-h-11" onClick={endNow}>
            Encerrar
          </Button>
        </div>
        <ProgressBar value={percent} label="Progresso da sessão" />
      </div>

      <FlipCard
        key={`${card.id}-${current.turn}`}
        flipped={flipped}
        backRef={backRef}
        className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300"
        front={
          <section
            aria-label="Frente do cartão"
            className="tinted flex min-h-60 flex-col items-center sm:min-h-72 justify-center gap-4 p-6 text-center"
          >
            <Badge variant="outline">{CARD_KIND_LABELS[card.kind]}</Badge>
            <p lang="en" className="text-3xl font-semibold break-words sm:text-4xl">
              {card.term}
            </p>
            <SpeakButton text={card.term} subject={card.term} />
            <p className="text-sm text-muted-foreground">Tente lembrar o significado antes de virar.</p>
          </section>
        }
        back={
          <section
            aria-label="Verso do cartão"
            className="tinted flex min-h-60 flex-col justify-center sm:min-h-72 gap-3 p-6 text-center"
          >
            <p lang="en" className="text-sm font-medium text-muted-foreground">
              {card.term}
            </p>
            <p className="text-2xl font-semibold break-words">{card.meaning}</p>
            {card.example ? (
              <div className="space-y-1.5">
                <p lang="en" className="text-sm text-muted-foreground italic break-words">
                  {card.example}
                </p>
                <SpeakButton text={card.example} label="Ouvir a frase" subject={card.example} />
              </div>
            ) : null}
            {card.note ? <p className="text-sm break-words">Nota: {card.note}</p> : null}
          </section>
        }
      />

      {flipped ? (
        <div role="group" aria-label="Como foi lembrar" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {REVIEW_GRADES.map((g) => {
            const preview = scheduleCard(card, g, today);
            return (
              <button
                key={g}
                type="button"
                onClick={() => grade(g)}
                aria-keyshortcuts={GRADE_STYLE[g].key}
                aria-label={`${REVIEW_GRADE_LABELS[g]}: volta ${preview.intervalDays === 0 ? 'hoje' : `em ${intervalLabel(preview.intervalDays)}`}`}
                style={{ '--tone': GRADE_STYLE[g].tone } as CSSProperties}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_14%,var(--card))] px-2 py-2 text-sm font-semibold outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
                )}
              >
                <span aria-hidden>{REVIEW_GRADE_LABELS[g]}</span>
                <span aria-hidden className="text-xs font-normal text-muted-foreground">
                  {preview.intervalDays === 0 ? 'hoje' : intervalLabel(preview.intervalDays)}
                </span>
                <kbd aria-hidden className="max-sm:hidden rounded border px-1 text-2xs font-normal text-muted-foreground">
                  {GRADE_STYLE[g].key}
                </kbd>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Button size="lg" className="min-h-11 px-6 text-base" onClick={flip}>
            Mostrar resposta
          </Button>
          <p className="text-xs text-muted-foreground max-sm:hidden">
            Espaço vira o cartão; depois, 1 a 4 avaliam.
          </p>
        </div>
      )}
    </div>
  );
}

/** A sessão de revisão: os cartões vencidos até hoje, um de cada vez. */
export function ReviewView() {
  const today = todayKey();
  const due = useDueCards(today);
  // A sessão trabalha numa cópia da lista: recarregar a consulta não pode trocar o cartão da frente.
  const [frozen, setFrozen] = useState<EnglishCard[]>();
  const [round, setRound] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  if (frozen === undefined && due.data) setFrozen(due.data);

  if (due.isError && !frozen) return <ErrorState error={due.error} onRetry={() => void due.refetch()} />;
  if (!frozen) return <RowsSkeleton rows={3} />;
  if (frozen.length === 0) return <NothingDue />;

  async function more() {
    setLoadingMore(true);
    try {
      const result = await due.refetch();
      setFrozen(result.data ?? []);
      setRound((n) => n + 1);
    } finally {
      setLoadingMore(false);
    }
  }

  return <Session key={round} cards={frozen} today={today} onMore={() => void more()} loadingMore={loadingMore} />;
}
