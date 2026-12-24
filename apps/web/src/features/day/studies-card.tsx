import { ArrowUpRight, Flame, GraduationCap } from 'lucide-react';
import { Link } from 'react-router';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { useStudySummary, useStudyTracks } from '@/features/studies/api';
import { todayKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';

/** O estudo de hoje em um olhar, com o caminho para /estudos. */
export function StudiesCard() {
  const today = todayKey();
  const { data } = useStudySummary(today);
  const { data: tracks } = useStudyTracks(today);
  // Sem resposta (carregando ou com erro), o Meu Dia segue sem este bloco.
  if (!data) return null;

  const { minutesToday, minutesThisWeek, weeklyTargetMinutes: target, streakDays } = data;
  const next = data.plannedTopics[0];
  const color = tracks?.find((t) => t.id === next?.trackId)?.color ?? 'sky';

  return (
    <section aria-labelledby="day-studies-title" className="surface p-4" style={paletteTone(color)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="day-studies-title" className="flex items-center gap-2 text-sm font-semibold">
          <GraduationCap className="size-4 text-muted-foreground" aria-hidden />
          Estudo de hoje
        </h2>
        <Link
          to="/estudos"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Ver estudos
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <Link
        to="/estudos"
        className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border p-3 transition-colors hover:bg-accent"
      >
        <span className="text-2xl font-semibold tabular">{formatDuration(minutesToday)}</span>
        <span className="min-w-0 flex-1 basis-48">
          <span className="block truncate text-sm font-medium">
            {next ? `A seguir: ${next.title}` : 'Nada planejado para hoje'}
          </span>
          <span className="block text-xs text-muted-foreground tabular">
            {formatDuration(minutesThisWeek)}
            {target > 0 ? ` de ${formatDuration(target)}` : ''} na semana
          </span>
          {target > 0 ? (
            <ProgressBar
              value={(minutesThisWeek / target) * 100}
              color="var(--tone)"
              className="mt-1.5"
              label="Meta de estudo da semana"
            />
          ) : null}
        </span>
        {streakDays > 0 ? (
          <span className="flex items-center gap-1 text-sm font-medium tabular">
            <Flame className="size-4 text-muted-foreground" aria-hidden />
            {streakDays} {streakDays === 1 ? 'dia' : 'dias'}
          </span>
        ) : null}
      </Link>
    </section>
  );
}
