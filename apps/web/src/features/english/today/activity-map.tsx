import type { EnglishSummaryDay } from '@ritmo/shared';
import { getISODay } from 'date-fns';
import { useState, type KeyboardEvent } from 'react';
import { fromDateKey } from '@/lib/dates';
import { activityLevel, describeDay } from '../logic';

const FILL = [6, 28, 50, 74, 100];
const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
const WEEKDAYS = ['Seg', '', 'Qua', '', 'Sex', '', 'Dom'];

const fill = (level: number) =>
  `color-mix(in oklab, var(--${level === 0 ? 'foreground' : 'tone'}) ${FILL[level]}%, transparent)`;

/**
 * 12 semanas, um quadrado por dia, de segunda a domingo (como o mapa dos hábitos). Passar o mouse,
 * tocar ou usar as setas do teclado mostra o dia embaixo.
 */
export function ActivityMap({ days }: { days: EnglishSummaryDay[] }) {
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
              aria-label={describeDay(day)}
              onClick={() => setCurrent(i)}
              onFocus={() => setCurrent(i)}
              onMouseEnter={() => setCurrent(i)}
              className="aspect-square w-full rounded-[4px] outline-offset-1 data-[on=true]:ring-2 data-[on=true]:ring-foreground"
              data-on={i === current}
              style={{ background: fill(activityLevel(day)) }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p className="tabular" aria-live="polite">
          {describeDay(shown)}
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
