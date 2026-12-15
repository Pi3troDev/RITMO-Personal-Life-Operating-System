import { AlertTriangle, Check, Headphones, RotateCw, Turtle, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { toast } from 'sonner';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { todayKey } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useCards, useLogPractice, useRefreshEnglish } from './api';
import {
  addActive,
  compareDictation,
  DICTATION_ROUND,
  durationLabel,
  pickSentences,
  toMinutes,
  type DictationResult,
  type DictationToken,
} from './logic';
import { speak, stopSpeaking, useSpeechSupport, type SpeechSpeed } from './speech';

interface Sentence {
  cardId: string;
  term: string;
  sentence: string;
}

interface Answer {
  sentence: Sentence;
  typed: string;
  result: DictationResult;
}

/** Palavra certa ou errada: cor, ícone escondido e texto para o leitor de tela. */
function Words({ tokens, wrongHint }: { tokens: DictationToken[]; wrongHint: string }) {
  return (
    <p lang="en" className="text-base leading-8 break-words">
      {tokens.map((t, i) => (
        <span key={i}>
          <span
            className={cn(
              'rounded px-1',
              t.ok
                ? 'bg-[color-mix(in_oklab,var(--primary)_18%,transparent)]'
                : 'bg-destructive/15 text-destructive underline decoration-wavy underline-offset-4',
            )}
          >
            {t.text}
            {t.ok ? null : <span className="sr-only"> ({wrongHint})</span>}
          </span>{' '}
        </span>
      ))}
    </p>
  );
}

function Round({
  sentences,
  today,
  onNewRound,
}: {
  sentences: Sentence[];
  today: string;
  onNewRound: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [checked, setChecked] = useState<Answer | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const log = useLogPractice();
  const refresh = useRefreshEnglish();
  const input = useRef<HTMLTextAreaElement>(null);
  const clock = useRef({ activeMs: 0, lastAt: 0 });

  const sentence = sentences[index];
  const finished = answers.length === sentences.length;

  useEffect(() => {
    clock.current.lastAt = Date.now();
    // Começa tocando a primeira frase (o clique em "Começar" libera o áudio no navegador).
    if (sentences[0]) speak(sentences[0].sentence);
    return stopSpeaking;
    // Só na montagem: a rodada é uma lista fixa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tick() {
    const now = Date.now();
    clock.current.activeMs = addActive(clock.current.activeMs, clock.current.lastAt, now);
    clock.current.lastAt = now;
  }

  function check(event?: FormEvent) {
    event?.preventDefault();
    if (!sentence || checked) return;
    tick();
    setChecked({ sentence, typed, result: compareDictation(sentence.sentence, typed) });
  }

  function next() {
    if (!checked) return;
    const all = [...answers, checked];
    setAnswers(all);
    setChecked(null);
    setTyped('');
    if (all.length === sentences.length) {
      stopSpeaking();
      setElapsedMs(clock.current.activeMs);
      void refresh();
      const perfect = all.filter((a) => a.result.perfect).length;
      log.mutate(
        {
          date: today,
          skill: 'listening',
          minutes: toMinutes(clock.current.activeMs),
          note: `Ditado: ${all.length} ${all.length === 1 ? 'frase' : 'frases'}, ${perfect} ${perfect === 1 ? 'perfeita' : 'perfeitas'}`,
        },
        { onError: () => toast.error('Não foi possível lançar o tempo na sua prática.') },
      );
      return;
    }
    const upcoming = sentences[all.length];
    setIndex(all.length);
    if (upcoming) speak(upcoming.sentence);
    input.current?.focus();
  }

  if (finished) {
    const perfect = answers.filter((a) => a.result.perfect).length;
    const words = answers.reduce((sum, a) => sum + a.result.total, 0);
    const right = answers.reduce((sum, a) => sum + a.result.correct, 0);
    return (
      <div className="mx-auto max-w-2xl space-y-4" style={paletteTone('violet')}>
        <section
          aria-labelledby="dictation-done"
          className="tinted space-y-4 p-6 text-center"
          style={{ '--grain': '25%' } as CSSProperties}
        >
          <Headphones className="mx-auto size-10 text-[var(--tone)]" aria-hidden />
          <div>
            <h2 id="dictation-done" className="text-xl font-semibold">
              Rodada concluída
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {perfect} de {answers.length} {answers.length === 1 ? 'frase perfeita' : 'frases perfeitas'} ·{' '}
              {right} de {words} palavras certas · {durationLabel(elapsedMs)}
            </p>
          </div>
          {log.isSuccess ? (
            <p className="text-sm" role="status">
              Lançamos {toMinutes(elapsedMs)} min de escuta na sua prática de hoje.
            </p>
          ) : null}
          <Button className="max-lg:min-h-11" onClick={onNewRound}>
            <RotateCw aria-hidden /> Nova rodada
          </Button>
        </section>
        <ol aria-label="Resumo das frases" className="space-y-2">
          {answers.map((a, i) => (
            <li key={i} className="rounded-xl border bg-card p-3 text-sm">
              <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                {a.result.perfect ? (
                  <Check className="size-3.5 text-[var(--primary)]" aria-hidden />
                ) : (
                  <X className="size-3.5 text-destructive" aria-hidden />
                )}
                {a.result.perfect ? 'Perfeita' : `${a.result.correct} de ${a.result.total} palavras`}
              </p>
              <Words tokens={a.result.expected} wrongHint="faltou ou errou" />
            </li>
          ))}
        </ol>
        <p className="text-center text-xs text-muted-foreground">
          O ditado não muda a data de revisão dos cartões: é só treino de ouvido.
        </p>
      </div>
    );
  }

  const play = (speed: SpeechSpeed) => sentence && speak(sentence.sentence, speed);
  const percent = (answers.length / sentences.length) * 100;

  return (
    <div className="mx-auto max-w-2xl space-y-4" style={paletteTone('violet')}>
      <div className="space-y-1.5">
        <p className="text-sm" aria-live="polite">
          Frase {index + 1} <span className="text-muted-foreground">de {sentences.length}</span>
        </p>
        <ProgressBar value={percent} label="Progresso da rodada" />
      </div>

      <section aria-label="Ditado" className="tinted space-y-4 p-4 sm:p-6" style={{ '--grain': '20%' } as CSSProperties}>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="max-lg:min-h-11" onClick={() => play('normal')}>
            <Volume2 aria-hidden /> Ouvir
          </Button>
          <Button type="button" variant="outline" className="max-lg:min-h-11" onClick={() => play('slow')}>
            <Turtle aria-hidden /> Ouvir devagar
          </Button>
        </div>

        <form onSubmit={check} className="space-y-3">
          <label htmlFor="dictation-text" className="text-sm font-medium">
            Escreva o que você ouviu
          </label>
          <Textarea
            id="dictation-text"
            ref={input}
            lang="en"
            rows={3}
            autoFocus
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            readOnly={!!checked}
            maxLength={600}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              // Enter confere; Shift+Enter quebra a linha.
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (checked) next();
                else check();
              }
            }}
            className="text-base"
          />
          {checked ? null : (
            <Button type="submit" className="max-lg:min-h-11">
              {typed.trim() ? 'Conferir' : 'Mostrar a frase'}
            </Button>
          )}
        </form>

        {checked ? (
          <div className="space-y-3" role="region" aria-label="Resultado" aria-live="polite">
            <p className="text-sm font-semibold">
              {checked.result.perfect
                ? 'Perfeito! Você acertou a frase toda.'
                : `${checked.result.correct} de ${checked.result.total} palavras certas.`}
            </p>
            <div>
              <p className="text-xs text-muted-foreground">A frase certa</p>
              <Words tokens={checked.result.expected} wrongHint="faltou ou errou" />
            </div>
            {checked.typed.trim() ? (
              <div>
                <p className="text-xs text-muted-foreground">O que você escreveu</p>
                <Words tokens={checked.result.typed} wrongHint="não está na frase" />
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Maiúsculas e pontuação não contam. Palavra do cartão: <span lang="en">{checked.sentence.term}</span>
            </p>
            <Button type="button" className="max-lg:min-h-11" onClick={next}>
              {answers.length + 1 === sentences.length ? 'Ver resultado' : 'Próxima frase'}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

/** Ditado: ouve uma frase dos seus cartões e escreve. Não mexe na revisão espaçada. */
export function DictationView() {
  const cards = useCards();
  const supported = useSpeechSupport();
  const [sentences, setSentences] = useState<Sentence[] | null>(null);
  const [round, setRound] = useState(0);
  const today = todayKey();

  useEffect(() => stopSpeaking, []);

  if (cards.isError) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <RowsSkeleton rows={3} />;

  const available = pickSentences(cards.data, Infinity, () => 0).length;

  function start() {
    if (!cards.data) return;
    setSentences(pickSentences(cards.data, DICTATION_ROUND));
    setRound((n) => n + 1);
  }

  if (sentences && sentences.length > 0) {
    return <Round key={round} sentences={sentences} today={today} onNewRound={() => setSentences(null)} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4" style={paletteTone('violet')}>
      {supported ? null : (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--amber)] p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--amber)]" aria-hidden />
          <p>
            Este navegador não tem voz para ler em inglês, então o ditado não funciona aqui. Tente o
            Chrome, o Edge ou o Safari.
          </p>
        </div>
      )}
      {available === 0 ? (
        <EmptyState
          icon={Headphones}
          title="Faltam frases para o ditado"
          description="O ditado usa a frase de exemplo dos seus cartões (de 3 a 30 palavras). Preencha o exemplo ao criar ou editar um cartão."
        />
      ) : (
        <section
          aria-labelledby="dictation-intro"
          className="tinted space-y-4 p-6 text-center"
          style={{ '--grain': '25%' } as CSSProperties}
        >
          <Headphones className="mx-auto size-10 text-[var(--tone)]" aria-hidden />
          <div>
            <h2 id="dictation-intro" className="text-xl font-semibold">
              Ditado
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Você ouve {Math.min(DICTATION_ROUND, available)} {Math.min(DICTATION_ROUND, available) === 1 ? 'frase' : 'frases'}{' '}
              dos seus cartões e escreve o que entendeu. Maiúsculas e pontuação não contam, e a nota
              da revisão não muda.
            </p>
          </div>
          <Button className="max-lg:min-h-11" disabled={!supported} onClick={start}>
            <Volume2 aria-hidden /> Começar
          </Button>
        </section>
      )}
    </div>
  );
}
