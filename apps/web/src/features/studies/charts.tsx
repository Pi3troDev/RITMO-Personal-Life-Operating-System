import type { StudyDay } from '@ritmo/shared';
import { format, getISODay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useState, type KeyboardEvent } from 'react';
import { fromDateKey } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import { heatLevel, type StudyWeek } from './summary';

const FILL = [6, 28, 50, 74, 100];
const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
const WEEKDAYS = ['Seg', '', 'Qua', '', 'Sex', '', 'Dom'];

const fill = (level: number) =>
  `color-mix(in oklab, var(--${level === 0 ? 'foreground' : 'tone'}) ${FILL[level]}%, transparent)`;

const shortDay = (key: string) => format(fromDateKey(key), 'd/MM');

/** As últimas semanas em barras, com a meta atual como uma linha tracejada. */
export function WeekBars({ weeks, target }: { weeks: StudyWeek[]; target: number }) {
  const max = Math.max(target, ...weeks.map((w) => w.minutes), 1);

  return (
    <figure>
      <div className="relative">
        {target > 0 ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-foreground/35"
            // A área das barras tem 8rem e fica acima dos 1,25rem das datas.
            style={{ bottom: `calc(1.25rem + ${(target / max) * 8}rem)` }}
          />
        ) : null}
        <ol aria-label="Minutos por semana" className="flex items-end gap-1 sm:gap-2">
          {weeks.map((week, i) => {
            const reached = target > 0 && week.minutes >= target;
            const current = i === weeks.length - 1;
            return (
              <li key={week.start} className="flex min-w-0 flex-1 flex-col items-center">
                <span className="sr-only">
                  Semana de {shortDay(week.start)}: {formatDuration(week.minutes)}
                  {reached ? ', meta alcançada' : ''}
                </span>
                <span aria-hidden className="text-2xs text-muted-foreground tabular max-sm:sr-only">
                  {week.minutes
                    ? `${(Math.round(week.minutes / 6) / 10).toLocaleString('pt-BR')}h`
                    : ''}
                </span>
                <span aria-hidden className="flex h-32 w-full items-end">
                  <span
                    title={`Semana de ${shortDay(week.start)}: ${formatDuration(week.minutes)}`}
                    className={cn(
                      'w-full rounded-t-md',
                      reached || current
                        ? 'bg-[var(--tone)]'
                        : 'bg-[color-mix(in_oklab,var(--tone)_48%,transparent)]',
                    )}
                    style={{
                      height: `${Math.max(week.minutes ? 3 : 1, (week.minutes / max) * 100)}%`,
                    }}
                  />
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'h-5 whitespace-nowrap pt-1 text-2xs tabular',
                    current ? 'font-semibold' : 'text-muted-foreground max-sm:even:invisible',
                  )}
                >
                  {shortDay(week.start)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {target > 0
          ? `A linha tracejada é a sua meta atual: ${formatDuration(target)} por semana.`
          : 'Defina uma meta semanal numa trilha para ver a linha aqui.'}
      </figcaption>
    </figure>
  );
}

function describe(day: StudyDay) {
  const date = format(fromDateKey(day.date), "d 'de' MMMM", { locale: ptBR });
  return `${date}: ${day.minutes ? formatDuration(day.minutes) : 'sem estudo registrado'}`;
}

/**
 * 12 semanas, um quadrado por dia, de segunda a domingo. Passar o mouse, tocar ou usar as setas do
 * teclado mostra o dia embaixo.
 */
export function StudyHeatmap({ days }: { days: StudyDay[] }) {
  const last = days.length - 1;
  const [current, setCurrent] = useState(last);
  const shown = days[Math.min(current, last)];
  if (!shown) return null;

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(last, current + step));
    setCurrent(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
  }

  return (
    <div>
      <div className="flex justify-center gap-2">
        <div aria-hidden className="grid grid-rows-7 gap-1 text-2xs text-muted-foreground">
          {WEEKDAYS.map((name, i) => (
            <span key={i} className="flex items-center">
              {name}
            </span>
          ))}
        </div>
        <div
          role="group"
          aria-label={`Mapa dos últimos ${days.length} dias`}
          onKeyDown={move}
          className="grid min-w-0 max-w-md flex-1 grid-flow-col gap-1 [grid-auto-columns:minmax(0,1fr)] [grid-template-rows:repeat(7,auto)]"
        >
          {/* Vãos até o dia da semana em que o período começa. */}
          {Array.from({ length: getISODay(fromDateKey(days[0]!.date)) - 1 }, (_, i) => (
            <span key={i} aria-hidden />
          ))}
          {days.map((day, i) => (
            <button
              key={day.date}
              type="button"
              data-index={i}
              tabIndex={i === current ? 0 : -1}
              aria-label={describe(day)}
              onClick={() => setCurrent(i)}
              onFocus={() => setCurrent(i)}
              onMouseEnter={() => setCurrent(i)}
              className="aspect-square w-full rounded-[4px] outline-offset-1 data-[on=true]:ring-2 data-[on=true]:ring-foreground"
              data-on={i === current}
              style={{ background: fill(heatLevel(day.minutes)) }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p className="tabular" aria-live="polite">
          {describe(shown)}
        </p>
        <p aria-hidden className="flex items-center gap-1">
          Menos
          {FILL.map((_, level) => (
            <span
              key={level}
              className="size-3 rounded-[3px]"
              style={{ background: fill(level) }}
            />
          ))}
          Mais
        </p>
      </div>
    </div>
  );
}
