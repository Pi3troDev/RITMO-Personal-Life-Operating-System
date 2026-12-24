import type { PaletteColor, StudySummary, StudyTrack } from '@ritmo/shared';
import { subDays } from 'date-fns';
import { CalendarCheck, Clock, Flame, Target, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { paletteTone } from '@/components/shared/palette';
import { ProgressBar } from '@/components/shared/progress';
import { ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { fromDateKey, toDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import type { StudyActions } from './actions';
import { useStudySessions } from './api';
import { StudyHeatmap, WeekBars } from './charts';
import { SessionList } from './session-list';
import { byWeek, daysLeftInWeek, streakText, weekLeftText } from './summary';

const PAGE = 10;

function Stat({
  label,
  value,
  hint,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  hint: ReactNode;
  icon: LucideIcon;
  color: PaletteColor;
}) {
  return (
    <li style={paletteTone(color)} className="surface p-4">
      <Icon className="size-5 text-[var(--tone)]" aria-hidden />
      <p className="eyebrow mt-2">{label}</p>
      <p className="text-2xl font-semibold tabular">{value}</p>
      <p className="text-xs text-muted-foreground tabular">{hint}</p>
    </li>
  );
}

function Panel({
  id,
  title,
  color,
  children,
}: {
  id: string;
  title: string;
  color: PaletteColor;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      style={{ ...paletteTone(color), '--grain': '12%' } as React.CSSProperties}
      className="surface min-w-0 p-4 sm:p-5"
    >
      <h2 id={id} className="mb-3 text-sm font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Recent({
  today,
  tracks,
  actions,
}: {
  today: string;
  tracks: StudyTrack[];
  actions: StudyActions;
}) {
  const from = toDateKey(subDays(fromDateKey(today), 29));
  const { data, isPending, isError, error, refetch } = useStudySessions(from, today);
  const [limit, setLimit] = useState(PAGE);

  if (isPending) return <RowsSkeleton rows={3} />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma sessão nos últimos 30 dias.</p>;
  }
  return (
    <>
      <SessionList
        sessions={data.slice(0, limit)}
        tracks={tracks}
        showDate
        onEdit={actions.editSession}
      />
      {data.length > limit ? (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setLimit(limit + PAGE)}>
          Ver mais
        </Button>
      ) : null}
    </>
  );
}

export function EvolutionView({
  summary,
  tracks,
  actions,
}: {
  summary: StudySummary;
  tracks: StudyTrack[];
  actions: StudyActions;
}) {
  const { days, minutesThisWeek: week, weeklyTargetMinutes: target, streakDays } = summary;
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  const studied = days.filter((day) => day.minutes > 0).length;
  // A primeira semana pode vir pela metade: ficam as 12 mais recentes.
  const weeks = byWeek(days).slice(-12);
  const perTrack = tracks
    .filter((t) => t.minutesThisWeek > 0 || (t.status === 'active' && t.weeklyTargetMinutes))
    .sort((a, b) => b.minutesThisWeek - a.minutesThisWeek);
  const most = Math.max(1, ...perTrack.map((t) => t.minutesThisWeek));

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Semana e meta"
          value={target > 0 ? `${Math.round((week / target) * 100)}%` : formatDuration(week)}
          hint={
            <>
              <span className="block">
                {target > 0
                  ? `${formatDuration(week)} de ${formatDuration(target)}`
                  : 'Sem meta definida'}
              </span>
              <span className="block">{weekLeftText(daysLeftInWeek(summary.date))}</span>
            </>
          }
          icon={Target}
          color="sky"
        />
        <Stat
          label="Sequência"
          value={`${streakDays} ${streakDays === 1 ? 'dia' : 'dias'}`}
          hint={streakText(streakDays, summary.minutesToday)}
          icon={Flame}
          color="amber"
        />
        <Stat
          label="Em 84 dias"
          value={formatDuration(total)}
          hint="de estudo registrado"
          icon={Clock}
          color="violet"
        />
        <Stat
          label="Dias com estudo"
          value={String(studied)}
          hint={`de ${days.length} dias`}
          icon={CalendarCheck}
          color="jade"
        />
      </ul>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel id="weeks-title" title="Semana a semana" color="sky">
          <WeekBars weeks={weeks} target={target} />
        </Panel>
        <Panel id="heat-title" title="Os últimos 84 dias" color="jade">
          <StudyHeatmap days={days} />
        </Panel>
        <Panel id="tracks-title" title="Por trilha nesta semana" color="violet">
          {perTrack.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada estudado em uma trilha ainda.</p>
          ) : (
            <ul className="space-y-3">
              {perTrack.map((track) => (
                <li key={track.id} style={paletteTone(track.color)}>
                  <p className="mb-1 flex justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{track.name}</span>
                    <span className="shrink-0 text-muted-foreground tabular">
                      {formatDuration(track.minutesThisWeek)}
                      {track.weeklyTargetMinutes
                        ? ` de ${formatDuration(track.weeklyTargetMinutes)}`
                        : ''}
                    </span>
                  </p>
                  <ProgressBar
                    value={(track.minutesThisWeek / (track.weeklyTargetMinutes ?? most)) * 100}
                    color="var(--tone)"
                    label={`Semana em ${track.name}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel id="recent-title" title="Sessões dos últimos 30 dias" color="gray">
          <Recent today={summary.date} tracks={tracks} actions={actions} />
        </Panel>
      </div>
    </div>
  );
}
