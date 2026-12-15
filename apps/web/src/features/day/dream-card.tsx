import { ArrowUpRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/shared/progress';
import { useDreamOfDay } from '@/features/dreams/api';
import { DreamPhoto } from '@/features/dreams/dream-photo';
import { dreamDateText } from '@/features/dreams/summary';
import { todayKey } from '@/lib/dates';

/** Um sonho por dia, para lembrar para onde o esforço de hoje vai. */
export function DreamOfDayCard() {
  const { data: dream } = useDreamOfDay(todayKey());
  // Sem sonho (ou carregando, ou com erro), o Meu Dia segue sem este bloco.
  if (!dream) return null;

  const date = dreamDateText(dream);
  const progress = Math.round(dream.progress);

  return (
    <section aria-labelledby="day-dream-title" className="surface p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="day-dream-title" className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-[var(--violet)]" aria-hidden />
          Sonho do dia
        </h2>
        <Link
          to="/sonhos"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Ver o mural
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <Link to="/sonhos" className="group flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-44">
          <DreamPhoto dream={dream} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-2xl leading-tight [overflow-wrap:anywhere]">
            {dream.title}
          </p>
          {dream.why ? (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{dream.why}</p>
          ) : null}
          <div className="mt-2 flex items-center gap-2">
            <ProgressBar
              value={progress}
              color="var(--violet)"
              label={`Progresso de ${dream.title}`}
            />
            <span className="text-sm font-semibold tabular">{progress}%</span>
          </div>
          {date ? <p className="mt-1 text-xs text-muted-foreground tabular">{date}</p> : null}
        </div>
      </Link>
    </section>
  );
}
