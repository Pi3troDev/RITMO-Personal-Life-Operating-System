import { Mark } from '@/features/day/performance/mark';
import { formatPercent } from '@/lib/format';
import { byMonth, rateOf, type DayTotal } from './insights-data';

/** A taxa de cada mês, em uma linha só. Meses sem nada previsto ficam vazios, sem virar zero. */
export function EvolutionChart({ totals }: { totals: DayTotal[] }) {
  const months = byMonth(totals).map((month, i, all) => ({
    ...month,
    rate: rateOf(month),
    x: ((i + 0.5) / all.length) * 100,
  }));
  const known = months.filter((m) => m.rate !== null);
  const last = known.at(-1);
  const best = known.reduce<(typeof known)[number] | undefined>(
    (top, m) => (!top || m.rate! > top.rate! ? m : top),
    undefined,
  );
  // Trechos seguidos: a linha não atravessa um mês sem dados.
  const runs = months.reduce<(typeof months)[]>(
    (all, month) => {
      if (month.rate === null) all.push([]);
      else all.at(-1)!.push(month);
      return all;
    },
    [[]],
  );

  return (
    <figure>
      <div className="flex gap-2">
        <div aria-hidden className="flex h-40 flex-col justify-between text-[11px] text-muted-foreground tabular">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
        <div className="relative h-40 min-w-0 flex-1">
          <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {[0, 50, 100].map((y) => (
              <line key={y} x1="0" x2="100" y1={y} y2={y} className="stroke-foreground/10" vectorEffect="non-scaling-stroke" />
            ))}
            {runs
              .filter((run) => run.length > 1)
              .map((run) => (
                <polyline
                  key={run[0]!.key}
                  fill="none"
                  stroke="var(--tone)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  points={run.map((m) => `${m.x},${100 - m.rate! * 100}`).join(' ')}
                />
              ))}
          </svg>
          {known.map((month) => (
            <Mark
              key={month.key}
              label={`${month.name}: ${formatPercent(month.rate!)} (${month.done} de ${month.expected})`}
              className="absolute flex size-6 -translate-x-1/2 translate-y-1/2 items-center justify-center"
              style={{ left: `${month.x}%`, bottom: `${month.rate! * 100}%` }}
            >
              <span className="size-2.5 rounded-full bg-[var(--tone)] ring-2 ring-card" />
              {month === last || month === best ? (
                <span className="pointer-events-none absolute -top-3 text-xs font-semibold tabular">
                  {formatPercent(month.rate!)}
                </span>
              ) : null}
            </Mark>
          ))}
        </div>
      </div>
      <div aria-hidden className="ml-10 grid grid-cols-12 pt-2 text-center text-[11px] text-muted-foreground">
        {months.map((m) => (
          <span key={m.key} className="max-sm:odd:invisible">
            {m.label}
          </span>
        ))}
      </div>
    </figure>
  );
}
