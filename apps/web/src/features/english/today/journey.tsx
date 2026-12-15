import { ENGLISH_LEVEL_LABELS, type EnglishSettings } from '@ritmo/shared';
import { cn } from '@/lib/utils';
import { levelSteps, reachedTarget, targetDateText } from '../logic';

/** A jornada de nível: do que você é hoje (A2) até o alvo (B2), com a data alvo embaixo. */
export function Journey({ settings, today }: { settings: EnglishSettings; today: string }) {
  const { level, targetLevel, targetDate } = settings;
  const steps = levelSteps(level, targetLevel);
  const reached = reachedTarget(level, targetLevel);
  const from = ENGLISH_LEVEL_LABELS[level];
  const to = ENGLISH_LEVEL_LABELS[targetLevel];

  return (
    <section aria-labelledby="english-journey-title" className="surface p-4 sm:p-5">
      <h2 id="english-journey-title" className="text-sm font-semibold">
        Sua jornada: {from} <span aria-hidden>→</span>
        <span className="sr-only">até</span> {to}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {reached
          ? `Você já está no nível ${from}. Que tal escolher um novo alvo nas configurações das aulas?`
          : targetDateText(targetDate, today)}
      </p>

      <ol aria-label="Níveis de inglês" className="mt-4 flex items-start">
        {steps.map((step, index) => {
          const done = step.state === 'done';
          const current = step.state === 'current';
          const path = step.state === 'path';
          return (
            <li key={step.level} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full items-center">
                <span
                  aria-hidden
                  className={cn(
                    'h-0.5 flex-1',
                    index === 0 && 'invisible',
                    done || current || path
                      ? 'bg-[color-mix(in_oklab,var(--primary)_55%,transparent)]'
                      : 'bg-border',
                  )}
                />
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                    done && 'border-transparent bg-primary text-primary-foreground',
                    current && 'border-primary bg-[color-mix(in_oklab,var(--primary)_22%,transparent)]',
                    path && !step.isTarget && 'border-dashed border-primary/60',
                    step.isTarget && !current && 'border-[var(--amber)] border-2',
                    step.state === 'beyond' && 'border-dashed text-muted-foreground',
                  )}
                >
                  {ENGLISH_LEVEL_LABELS[step.level]}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'h-0.5 flex-1',
                    index === steps.length - 1 && 'invisible',
                    done || (current && !reached) || (path && !step.isTarget)
                      ? 'bg-[color-mix(in_oklab,var(--primary)_55%,transparent)]'
                      : 'bg-border',
                  )}
                />
              </div>
              <span
                className={cn(
                  'min-h-4 text-2xs',
                  current ? 'font-semibold text-foreground' : 'text-muted-foreground',
                  step.isTarget && !current && 'font-semibold text-[var(--amber)]',
                )}
              >
                {current ? 'Agora' : step.isTarget ? 'Alvo' : done ? 'Superado' : ''}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
