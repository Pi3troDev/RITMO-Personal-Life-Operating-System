import type { PlanDay } from '@ritmo/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlanDayDialog } from './dialogs';
import { PLAN_WEEKDAYS, WORKOUT_TYPE } from './labels';
import { Section } from './section';

export function PlanView({ plan }: { plan: PlanDay[] }) {
  const [editing, setEditing] = useState<number>();
  return (
    <Section title="Plano da semana">
      <ul className="divide-y">
        {PLAN_WEEKDAYS.map((name, index) => {
          const day = plan.find((item) => item.weekday === index + 1);
          return (
            <li key={name} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="grid min-w-0 gap-1 sm:grid-cols-[6rem_1fr]">
                <h3 className="text-sm font-semibold">{name}</h3>
                {day ? (
                  <div className="min-w-0">
                    <p className="text-sm break-words">
                      {day.title}{' '}
                      <span className="text-muted-foreground">· {WORKOUT_TYPE[day.type]}</span>
                    </p>
                    {day.details ? (
                      <p className="text-sm break-words whitespace-pre-line text-muted-foreground">
                        {day.details}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Sem treino</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="max-lg:h-11"
                aria-label={`${day ? 'Editar' : 'Planejar'} ${name.toLowerCase()}`}
                onClick={() => setEditing(index + 1)}
              >
                {day ? 'Editar' : 'Planejar'}
              </Button>
            </li>
          );
        })}
      </ul>
      {editing ? (
        <PlanDayDialog
          weekday={editing}
          day={plan.find((item) => item.weekday === editing)}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </Section>
  );
}
