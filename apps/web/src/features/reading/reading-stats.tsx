import type { ReadingSummary } from '@ritmo/shared';
import { BookCheck, BookOpen, Flame, type LucideIcon } from 'lucide-react';
import { format } from 'date-fns';
import { formatShortDate, fromDateKey, WEEKDAY_INITIAL } from '@/lib/dates';
import { cn } from '@/lib/utils';

function Tile({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  hint: string;
  tone: string;
}) {
  return (
    <div className="surface flex items-center gap-3 p-4" style={{ '--tone': tone } as React.CSSProperties}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--tone)_20%,transparent)] text-[var(--tone)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block text-2xl font-semibold tabular leading-tight">{value}</span>
        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
      </span>
    </div>
  );
}

/** Páginas por dia nos últimos 14 dias. */
function PagesChart({ days }: { days: ReadingSummary['days'] }) {
  const max = Math.max(1, ...days.map((d) => d.pages));
  return (
    <section aria-labelledby="pages-chart-title" className="surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="pages-chart-title" className="text-sm font-semibold">
          Páginas por dia
        </h2>
        <span className="text-xs text-muted-foreground">últimos 14 dias</span>
      </div>
      <ul className="mt-3 flex h-28 items-end gap-1">
        {days.map((day, i) => {
          const date = fromDateKey(day.date);
          const text = `${formatShortDate(date)}: ${day.pages} ${day.pages === 1 ? 'página' : 'páginas'}`;
          return (
            <li
              key={day.date}
              title={text}
              aria-label={text}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-[10px] tabular text-muted-foreground opacity-0 group-hover:opacity-100">
                {day.pages}
              </span>
              <span
                aria-hidden
                className={cn(
                  'w-full max-w-6 rounded-t-[4px]',
                  day.pages === 0 ? 'bg-foreground/10' : 'bg-[var(--area-leitura)]',
                  i < days.length - 1 && day.pages > 0 && 'opacity-70 group-hover:opacity-100',
                )}
                style={{ height: day.pages === 0 ? 3 : `${Math.max(6, (day.pages / max) * 72)}%` }}
              />
              <span aria-hidden className="text-[10px] text-muted-foreground">
                {WEEKDAY_INITIAL[Number(format(date, 'i')) % 7]}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ReadingStats({ summary }: { summary: ReadingSummary }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        <Tile
          icon={BookOpen}
          label="Páginas hoje"
          value={summary.pagesToday}
          hint={`${summary.pagesLast7} nos últimos 7 dias`}
          tone="var(--area-leitura)"
        />
        <Tile
          icon={Flame}
          label="Dias seguidos"
          value={summary.streakDays}
          hint={summary.streakDays > 0 ? 'lendo sem parar' : 'comece hoje'}
          tone="var(--coral)"
        />
        <Tile
          icon={BookCheck}
          label="Lidos no ano"
          value={summary.finishedThisYear}
          hint="livros terminados"
          tone="var(--violet)"
        />
      </div>
      <PagesChart days={summary.days} />
    </div>
  );
}
