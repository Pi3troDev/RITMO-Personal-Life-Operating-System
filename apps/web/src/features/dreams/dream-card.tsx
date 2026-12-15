import type { Dream } from '@ritmo/shared';
import { CalendarClock, Compass, Pencil, Trophy } from 'lucide-react';
import { Link } from 'react-router';
import { ProgressBar } from '@/components/shared/progress';
import { Button } from '@/components/ui/button';
import { DreamPhoto } from './dream-photo';
import { dreamDateText } from './summary';

/** Um sonho no mural: a foto em destaque, com o título e a data sobre ela. */
export function DreamCard({
  dream,
  goalName,
  busy,
  onEdit,
  onAchieve,
}: {
  dream: Dream;
  /** Nome do objetivo ligado, se houver. */
  goalName?: string;
  busy: boolean;
  onEdit: () => void;
  onAchieve: () => void;
}) {
  const date = dreamDateText(dream);
  const achieved = dream.achievedAt !== null;
  const progress = Math.round(dream.progress);

  return (
    <li className="surface group flex flex-col overflow-hidden transition-transform hover:-translate-y-1">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted sm:aspect-[3/4]">
        <DreamPhoto
          dream={dream}
          className="group-hover:scale-105 motion-reduce:group-hover:scale-100"
        />
        {/* Escurece o pé da foto para o texto branco ser lido em qualquer imagem. */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
        {/* Quem posiciona é a div: o glass.css força `position: relative` em todo botão. */}
        <div className="absolute right-2 top-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Editar ${dream.title}`}
            onClick={onEdit}
            className="size-11 rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65 hover:text-white"
          >
            <Pencil aria-hidden />
          </Button>
        </div>
        {achieved ? (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            <Trophy className="size-3.5" aria-hidden /> Realizado
          </span>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 space-y-2 p-4 text-white">
          <h2 className="font-serif text-2xl leading-tight [overflow-wrap:anywhere]">
            {dream.title}
          </h2>
          {date ? (
            <p className="flex items-center gap-1.5 text-xs text-white/85 tabular">
              <CalendarClock className="size-3.5" aria-hidden />
              {date}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <ProgressBar
              value={progress}
              color="white"
              className="bg-white/25"
              label={`Progresso de ${dream.title}`}
            />
            <span className="text-sm font-semibold tabular">{progress}%</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {dream.why ? (
          <p className="line-clamp-3 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {dream.why}
          </p>
        ) : null}
        {dream.goalId ? (
          <Link
            to={`/objetivos?objetivo=${dream.goalId}`}
            className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <Compass className="size-3.5 shrink-0 text-[var(--violet)]" aria-hidden />
            <span className="truncate">Progresso do objetivo {goalName ?? 'ligado'}</span>
          </Link>
        ) : null}
        {!achieved ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={onAchieve}
            aria-label={`Marcar ${dream.title} como realizado`}
            className="mt-auto max-lg:h-11"
          >
            <Trophy aria-hidden /> Marcar como realizado
          </Button>
        ) : null}
      </div>
    </li>
  );
}
