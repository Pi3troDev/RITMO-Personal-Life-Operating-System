import { ENGLISH_SKILLS, ENGLISH_SKILL_LABELS, type EnglishSummary } from '@ritmo/shared';
import { ProgressBar } from '@/components/shared/progress';
import { formatDuration } from '@/lib/format';
import { skillBarPercent } from '../logic';
import { SKILL_STYLE } from '../skills';

/** Os minutos da semana em cada habilidade, medidos contra a meta semanal (barra cheia = a meta). */
export function WeekBars({ week }: { week: EnglishSummary['week'] }) {
  const { minutesBySkill, totalMinutes, goalMinutes, classMinutes } = week;
  const goal = goalMinutes && goalMinutes > 0 ? goalMinutes : null;
  const largest = Math.max(...ENGLISH_SKILLS.map((skill) => minutesBySkill[skill]));
  const left = goal ? goal - totalMinutes : 0;

  return (
    <section aria-labelledby="english-week-title" className="surface p-4 sm:p-5">
      <h2 id="english-week-title" className="text-sm font-semibold">
        Esta semana
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {goal
          ? left > 0
            ? `${formatDuration(totalMinutes)} de ${formatDuration(goal)} · faltam ${formatDuration(left)}`
            : `${formatDuration(totalMinutes)} de ${formatDuration(goal)}: meta alcançada.`
          : `${formatDuration(totalMinutes)} nesta semana. Defina uma meta semanal nas configurações das aulas.`}
        {classMinutes > 0 ? ` (${formatDuration(classMinutes)} em aulas)` : ''}
      </p>
      <ul className="mt-4 space-y-3">
        {ENGLISH_SKILLS.map((skill) => {
          const { icon: Icon, tone } = SKILL_STYLE[skill];
          const minutes = minutesBySkill[skill];
          return (
            <li key={skill}>
              <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <Icon className="size-4" style={{ color: tone }} aria-hidden />
                  {ENGLISH_SKILL_LABELS[skill]}
                </span>
                <span className="text-muted-foreground tabular">{formatDuration(minutes)}</span>
              </div>
              <ProgressBar
                value={skillBarPercent(minutes, goal, largest)}
                color={tone}
                label={`${ENGLISH_SKILL_LABELS[skill]}: ${formatDuration(minutes)}${goal ? ` da meta de ${formatDuration(goal)}` : ''}`}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
