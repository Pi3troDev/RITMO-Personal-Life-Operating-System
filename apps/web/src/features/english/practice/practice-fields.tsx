import { ENGLISH_SKILLS, ENGLISH_SKILL_LABELS, type EnglishSkill } from '@ritmo/shared';
import { cn } from '@/lib/utils';
import { QUICK_MINUTES } from '../logic';
import { SKILL_STYLE } from '../skills';

/** As quatro habilidades como botões grandes (uma escolhida por vez). */
export function SkillPicker({
  value,
  onChange,
  idPrefix,
}: {
  value: EnglishSkill | null;
  onChange: (skill: EnglishSkill) => void;
  idPrefix: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Habilidade"
      id={`${idPrefix}-skill`}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {ENGLISH_SKILLS.map((skill) => {
        const { icon: Icon, tone } = SKILL_STYLE[skill];
        const on = value === skill;
        return (
          <button
            key={skill}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(skill)}
            style={{ '--tone': tone } as React.CSSProperties}
            className={cn(
              'flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
              on
                ? 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_20%,transparent)]'
                : 'hover:border-[var(--tone)]',
            )}
          >
            <Icon className="size-4 shrink-0 text-[var(--tone)]" aria-hidden />
            {ENGLISH_SKILL_LABELS[skill]}
          </button>
        );
      })}
    </div>
  );
}

/** Minutos prontos para um toque. */
export function QuickMinutes({ value, onPick }: { value: string; onPick: (minutes: string) => void }) {
  return (
    <div role="group" aria-label="Minutos prontos" className="flex flex-wrap gap-1.5">
      {QUICK_MINUTES.map((minutes) => (
        <button
          key={minutes}
          type="button"
          aria-pressed={value === String(minutes)}
          onClick={() => onPick(String(minutes))}
          className={cn(
            'min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium tabular',
            value === String(minutes) &&
              'border-[var(--tone,var(--primary))] bg-[color-mix(in_oklab,var(--tone,var(--primary))_24%,transparent)]',
          )}
        >
          {minutes} min
        </button>
      ))}
    </div>
  );
}
