import {
  ENGLISH_LEVELS,
  ENGLISH_LEVEL_LABELS,
  englishSettingsInputSchema,
  type EnglishLevel,
  type EnglishSettings,
} from '@ritmo/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { DATE_MIN, Field, FormDialog, NativeSelect } from '@/features/studies/form-dialog';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/http';
import { useSaveSettings } from '../api';
import { parseKeywords } from '../logic';

/** Palavras que identificam as aulas, meta semanal, nível e data alvo. */
export function SettingsDialog({
  settings,
  onClose,
}: {
  settings: EnglishSettings;
  onClose: () => void;
}) {
  const [keywords, setKeywords] = useState(settings.classKeywords.join(', '));
  const [goal, setGoal] = useState(
    settings.weeklyGoalMinutes === null ? '' : String(settings.weeklyGoalMinutes),
  );
  const [level, setLevel] = useState<EnglishLevel>(settings.level);
  const [targetLevel, setTargetLevel] = useState<EnglishLevel>(settings.targetLevel);
  const [targetDate, setTargetDate] = useState(settings.targetDate ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useSaveSettings();
  const change = <T,>(set: (value: T) => void, value: T) => {
    set(value);
    setError(null);
  };

  function submit() {
    const parsed = englishSettingsInputSchema.safeParse({
      classKeywords: parseKeywords(keywords),
      weeklyGoalMinutes: goal.trim() ? Number(goal.replace(',', '.')) : null,
      level,
      targetLevel,
      targetDate: targetDate || null,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(
        issue?.path[0] === 'targetDate'
          ? 'Informe uma data válida.'
          : issue?.path[0] === 'weeklyGoalMinutes' && issue.code === 'invalid_type'
            ? 'Informe a meta em minutos.'
            : (issue?.message ?? 'Dados inválidos.'),
      );
      return;
    }
    save.mutate(parsed.data, {
      onSuccess: () => {
        toast.success('Configurações salvas.');
        onClose();
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  }

  return (
    <FormDialog
      title="Configurações do inglês"
      description="Como achar suas aulas na Agenda e o que você quer alcançar."
      color="amber"
      submitLabel="Salvar"
      busy={save.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field label="Palavras do nome das aulas" htmlFor="english-keywords">
        <Input
          id="english-keywords"
          value={keywords}
          placeholder="inglês, english, conversação"
          aria-describedby="english-keywords-help"
          onChange={(e) => change(setKeywords, e.target.value)}
        />
        <p id="english-keywords-help" className="text-xs text-muted-foreground">
          Separe por vírgula (até 10). Um evento do Google Calendar vira aula quando o nome tem
          alguma delas. Maiúsculas e acentos não importam.
        </p>
      </Field>

      <Field label="Meta semanal (minutos)" htmlFor="english-goal">
        <Input
          id="english-goal"
          type="number"
          inputMode="numeric"
          min={0}
          max={3000}
          value={goal}
          placeholder="150"
          onChange={(e) => change(setGoal, e.target.value)}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Meu nível agora" htmlFor="english-level">
          <NativeSelect
            id="english-level"
            value={level}
            onChange={(e) => change(setLevel, e.target.value as EnglishLevel)}
          >
            {ENGLISH_LEVELS.map((value) => (
              <option key={value} value={value}>
                {ENGLISH_LEVEL_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Nível que quero alcançar" htmlFor="english-target-level">
          <NativeSelect
            id="english-target-level"
            value={targetLevel}
            onChange={(e) => change(setTargetLevel, e.target.value as EnglishLevel)}
          >
            {ENGLISH_LEVELS.map((value) => (
              <option key={value} value={value}>
                {ENGLISH_LEVEL_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <Field label="Até quando (opcional)" htmlFor="english-target-date">
        <Input
          id="english-target-date"
          type="date"
          min={DATE_MIN}
          value={targetDate}
          onChange={(e) => change(setTargetDate, e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
