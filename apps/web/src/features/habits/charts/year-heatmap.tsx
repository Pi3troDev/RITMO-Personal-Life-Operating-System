import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { fromDateKey } from '@/lib/dates';
import { heatLevel, type DayTotal } from './insights-data';

const FILL = [10, 30, 52, 75, 100];
const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

const fill = (level: number) => `color-mix(in oklab, var(--tone) ${FILL[level]}%, transparent)`;

function describe(total: DayTotal) {
  const date = format(fromDateKey(total.date), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
  if (total.expected === 0) return `${date}: nada registrado`;
  const partial = total.partial ? `, ${total.partial} em parte` : '';
  return `${date}: ${total.done} de ${total.expected} feitos${partial}`;
}

/**
 * O ano inteiro, um quadrado por dia: quanto mais cheio, mais cor. Passar o mouse, tocar ou usar as
 * setas do teclado mostra o dia embaixo.
 */
export function YearHeatmap({ totals }: { totals: DayTotal[] }) {
  const last = totals.length - 1;
  const [current, setCurrent] = useState(last);
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const shown = totals[Math.min(current, last)]!;

  // Começa mostrando os dias recentes.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  function move(event: KeyboardEvent) {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(last, current + step));
    setCurrent(next);
    grid.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
  }

  return (
    <div>
      <div ref={scroller} className="relative overflow-x-auto pb-2 scrollbar-thin">
        <div
          ref={grid}
          role="group"
          aria-label="Mapa dos últimos doze meses"
          onKeyDown={move}
          className="grid w-max grid-flow-col grid-rows-7 gap-[3px]"
        >
          {/* Vãos até o dia da semana em que o período começa. */}
          {Array.from({ length: fromDateKey(totals[0]!.date).getDay() }, (_, i) => (
            <span key={i} aria-hidden />
          ))}
          {totals.map((total, i) => {
            const level = heatLevel(total);
            return (
              <button
                key={total.date}
                type="button"
                data-index={i}
                tabIndex={i === current ? 0 : -1}
                aria-label={describe(total)}
                onClick={() => setCurrent(i)}
                onFocus={() => setCurrent(i)}
                onMouseEnter={() => setCurrent(i)}
                className="size-3.5 rounded-[3px] outline-offset-1 data-[on=true]:ring-2 data-[on=true]:ring-foreground"
                data-on={i === current}
                style={{
                  background: level === null ? 'color-mix(in oklab, var(--foreground) 5%, transparent)' : fill(level),
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p className="tabular" aria-live="polite">
          {describe(shown)}
        </p>
        <p aria-hidden className="flex items-center gap-1">
          Menos
          {FILL.map((_, level) => (
            <span key={level} className="size-3 rounded-[3px]" style={{ background: fill(level) }} />
          ))}
          Mais
        </p>
      </div>
    </div>
  );
}
