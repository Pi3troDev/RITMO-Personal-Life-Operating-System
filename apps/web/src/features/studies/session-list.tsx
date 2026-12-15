import type { StudySession, StudyTrack } from '@ritmo/shared';
import { BookOpen, Pencil } from 'lucide-react';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import { formatRelativeDay, fromDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';

export function SessionList({
  sessions,
  tracks,
  showDate,
  onEdit,
}: {
  sessions: StudySession[];
  tracks: StudyTrack[];
  showDate?: boolean;
  onEdit: (session: StudySession) => void;
}) {
  return (
    <ul className="space-y-2">
      {sessions.map((session) => {
        const track = tracks.find((t) => t.id === session.trackId);
        const details = [
          showDate ? formatRelativeDay(fromDateKey(session.date)) : null,
          track?.name ?? 'Sem trilha',
          session.notes || null,
        ].filter(Boolean);
        return (
          <li
            key={session.id}
            style={paletteTone(track?.color ?? 'gray')}
            className="flex items-center gap-3 rounded-xl border border-[color-mix(in_oklab,var(--tone)_30%,var(--border))] bg-[color-mix(in_oklab,var(--tone)_9%,transparent)] p-2.5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--tone)_22%,transparent)] text-[var(--tone)]">
              <BookOpen className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{session.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {details.join(' · ')}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular">
              {formatDuration(session.minutes)}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar a sessão ${session.title}`}
              onClick={() => onEdit(session)}
            >
              <Pencil aria-hidden />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
