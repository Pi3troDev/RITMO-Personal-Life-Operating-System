import type { Performance } from '@ritmo/shared';
import { useAreaMap } from '@/features/areas/api';
import { areaColorVar } from '@/lib/area-color';
import { formatDuration } from '@/lib/format';
import { plural } from './summary';

/** Para onde foi o esforço. O nome e os números acompanham cada barra. */
export function AreaEffort({ areas }: { areas: Performance['areas'] }) {
  const map = useAreaMap();
  if (areas.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhuma tarefa concluída neste período.
      </p>
    );
  }
  const total = areas.reduce((sum, a) => sum + a.tasksDone, 0);
  return (
    <ul className="space-y-2.5">
      {areas.map((entry) => {
        const area = entry.areaId ? map.get(entry.areaId) : undefined;
        const share = Math.round((entry.tasksDone / total) * 100);
        return (
          <li
            key={entry.areaId ?? 'sem-area'}
            style={{ '--tone': areaColorVar(area?.color) } as React.CSSProperties}
            className="rounded-xl border border-[color-mix(in_oklab,var(--tone)_35%,transparent)] bg-[color-mix(in_oklab,var(--tone)_12%,transparent)] p-3"
          >
            <p className="flex items-center gap-2 text-sm">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full bg-[var(--tone)] shadow-[0_0_8px_var(--tone)]"
              />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {area?.name ?? 'Sem área'}
              </span>
              <span className="text-base font-semibold tabular">{share}%</span>
            </p>
            <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-foreground/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[color-mix(in_oklab,var(--tone)_55%,transparent)] to-[var(--tone)]"
                style={{ width: `${share}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground tabular">
              {plural(entry.tasksDone, 'tarefa', 'tarefas')}
              {entry.minutes > 0 ? ` · ${formatDuration(entry.minutes)} estimados` : ''}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
