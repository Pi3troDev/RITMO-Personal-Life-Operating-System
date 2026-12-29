import type { ReviewNumbers, ReviewOverview } from '@ritmo/shared';
import { useId, type ReactNode } from 'react';
import { fromDateKey, formatShortDate } from '@/lib/dates';
import { formatCurrency, formatDuration } from '@/lib/format';
import { MOOD_LABELS, plural } from './labels';

/** Um número em destaque; `before` é o mesmo número no período anterior. */
function Figure({ label, value, before }: { label: string; value: string; before?: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-xl font-semibold tracking-tight tabular">{value}</dd>
      {before != null ? <dd className="text-xs text-muted-foreground tabular">antes: {before}</dd> : null}
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="surface p-4 sm:p-5">
      <h3 id={id} className="text-sm font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Figures({ children }: { children: ReactNode }) {
  return <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">{children}</dl>;
}

/** Só aparece o que tem registro no período; o anterior entra como "antes", quando existe. */
function Blocks({ current, previous }: { current: ReviewNumbers; previous: ReviewNumbers }) {
  const { tasks, habits, study, reading, finance, health, spiritual, goals, moods } = current;
  const before = previous;
  const money = (cents: number) => formatCurrency(cents);
  return (
    <>
      {tasks ? (
        <Block title="Tarefas">
          <Figures>
            <Figure label="Concluídas" value={String(tasks.completed)} before={before.tasks && String(before.tasks.completed)} />
            <Figure
              label="Ficaram para depois"
              value={String(tasks.unfinished)}
              before={before.tasks && String(before.tasks.unfinished)}
            />
          </Figures>
        </Block>
      ) : null}
      {habits ? (
        <Block title="Hábitos">
          <Figures>
            <Figure label="Feitos" value={String(habits.done)} before={before.habits && String(before.habits.done)} />
            <Figure
              label="Previstos"
              value={String(habits.expected)}
              before={before.habits && String(before.habits.expected)}
            />
          </Figures>
          {habits.skipped > 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">{plural(habits.skipped, 'folga', 'folgas')}</p>
          ) : null}
        </Block>
      ) : null}
      {study ? (
        <Block title="Estudos">
          <Figures>
            <Figure
              label="Tempo de estudo"
              value={formatDuration(study.minutes)}
              before={before.study && formatDuration(before.study.minutes)}
            />
            <Figure label="Sessões" value={String(study.sessions)} before={before.study && String(before.study.sessions)} />
          </Figures>
        </Block>
      ) : null}
      {reading ? (
        <Block title="Leitura">
          <Figures>
            <Figure label="Páginas lidas" value={String(reading.pages)} before={before.reading && String(before.reading.pages)} />
            <Figure
              label="Livros terminados"
              value={String(reading.booksFinished)}
              before={before.reading && String(before.reading.booksFinished)}
            />
          </Figures>
        </Block>
      ) : null}
      {finance ? (
        <Block title="Finanças">
          <Figures>
            <Figure
              label="Entradas"
              value={money(finance.incomeCents)}
              before={before.finance && money(before.finance.incomeCents)}
            />
            <Figure
              label="Saídas"
              value={money(finance.expenseCents)}
              before={before.finance && money(before.finance.expenseCents)}
            />
            <Figure
              label="Entradas menos saídas"
              value={money(finance.incomeCents - finance.expenseCents)}
              before={before.finance && money(before.finance.incomeCents - before.finance.expenseCents)}
            />
            <Figure
              label="Para reserva e investimento"
              value={money(finance.reservedCents)}
              before={before.finance && money(before.finance.reservedCents)}
            />
          </Figures>
        </Block>
      ) : null}
      {health ? (
        <Block title="Saúde">
          <Figures>
            {health.workouts > 0 ? (
              <>
                <Figure label="Treinos" value={String(health.workouts)} before={before.health && String(before.health.workouts)} />
                <Figure
                  label="Tempo de treino"
                  value={formatDuration(health.workoutMinutes)}
                  before={before.health && formatDuration(before.health.workoutMinutes)}
                />
              </>
            ) : null}
            {health.averageWaterMl != null ? (
              <Figure
                label={`Água por dia (${plural(health.waterDays, 'dia', 'dias')})`}
                value={`${health.averageWaterMl} ml`}
                before={before.health?.averageWaterMl != null ? `${before.health.averageWaterMl} ml` : null}
              />
            ) : null}
            {health.averageSleepMinutes != null ? (
              <Figure
                label={`Sono por noite (${plural(health.sleepNights, 'noite', 'noites')})`}
                value={formatDuration(health.averageSleepMinutes)}
                before={
                  before.health?.averageSleepMinutes != null
                    ? formatDuration(before.health.averageSleepMinutes)
                    : null
                }
              />
            ) : null}
          </Figures>
        </Block>
      ) : null}
      {spiritual ? (
        <Block title="Espiritualidade">
          <Figures>
            <Figure
              label="Capítulos lidos"
              value={String(spiritual.chapters)}
              before={before.spiritual && String(before.spiritual.chapters)}
            />
            <Figure
              label="Dias com oração"
              value={String(spiritual.prayerDays)}
              before={before.spiritual && String(before.spiritual.prayerDays)}
            />
            {spiritual.prayerMinutes > 0 ? (
              <Figure
                label="Tempo de oração"
                value={formatDuration(spiritual.prayerMinutes)}
                before={before.spiritual && formatDuration(before.spiritual.prayerMinutes)}
              />
            ) : null}
          </Figures>
        </Block>
      ) : null}
      {moods ? (
        <Block title="Humor anotado">
          <Figures>
            {Object.entries(MOOD_LABELS)
              .filter(([mood]) => moods[mood])
              .map(([mood, label]) => (
                <Figure
                  key={mood}
                  label={label}
                  value={plural(moods[mood]!, 'dia', 'dias')}
                  before={before.moods && plural(before.moods[mood] ?? 0, 'dia', 'dias')}
                />
              ))}
          </Figures>
        </Block>
      ) : null}
      {goals ? (
        <Block title="Objetivos">
          <ul className="mt-3 space-y-2">
            {goals.moved.map((goal) => (
              <li key={goal.goalId} className="min-w-0">
                <p className="break-words text-sm font-medium">{goal.name}</p>
                <p className="text-xs text-muted-foreground">
                  {[
                    goal.milestonesDone > 0 && plural(goal.milestonesDone, 'marco', 'marcos'),
                    goal.tasksDone > 0 && plural(goal.tasksDone, 'tarefa', 'tarefas'),
                    goal.habitDays > 0 && plural(goal.habitDays, 'dia de hábito', 'dias de hábito'),
                    goal.studyMinutes > 0 && `${formatDuration(goal.studyMinutes)} de estudo`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </li>
            ))}
          </ul>
          {goals.idle.length > 0 ? (
            <p className="mt-3 break-words text-xs text-muted-foreground">
              Sem registro no período: {goals.idle.join(', ')}
            </p>
          ) : null}
        </Block>
      ) : null}
    </>
  );
}

export function PeriodNumbers({ overview }: { overview: ReviewOverview }) {
  const { current, previous, comparisonStart, comparisonEnd, comparedToDate } = overview.snapshot;
  const day = (key: string) => formatShortDate(fromDateKey(key));
  const empty = Object.values(current).every((section) => section === null);
  return (
    <section aria-labelledby="numbers-title" className="space-y-3">
      <div>
        <h2 id="numbers-title" className="text-xl font-semibold tracking-tight">
          Números do período
        </h2>
        {empty ? null : (
          <p className="text-xs text-muted-foreground">
            “Antes” é de {day(comparisonStart)} a {day(comparisonEnd)}
            {comparedToDate ? ', até o mesmo dia' : ''}.
          </p>
        )}
      </div>
      {empty ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nada registrado neste período. Você ainda pode escrever a sua reflexão.
        </p>
      ) : (
        <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Blocks current={current} previous={previous} />
        </div>
      )}
    </section>
  );
}
