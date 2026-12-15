import type { EnglishSkill } from '@ritmo/shared';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DATE_MIN } from '@/features/studies/form-dialog';
import { todayKey } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { useSavePractice } from '../api';
import { checkPractice } from '../logic';
import { QuickMinutes, SkillPicker } from './practice-fields';

/** O registro rápido: habilidade, minutos e dia, sem abrir diálogo. */
export function PracticeForm() {
  const today = todayKey();
  const [skill, setSkill] = useState<EnglishSkill | null>(null);
  const [minutes, setMinutes] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = useSavePractice();

  function submit(event: FormEvent) {
    event.preventDefault();
    const checked = checkPractice({ date, skill, minutes, note, today });
    if ('error' in checked) {
      setError(checked.error);
      return;
    }
    save.mutate(
      { input: checked.input },
      {
        onSuccess: () => {
          toast.success('Prática registrada.');
          setSkill(null);
          setMinutes('');
          setNote('');
          setError(null);
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate aria-labelledby="practice-form-title" className="surface space-y-4 p-4 sm:p-5">
      <h2 id="practice-form-title" className="text-sm font-semibold">
        Registrar prática
      </h2>
      <SkillPicker
        idPrefix="practice-new"
        value={skill}
        onChange={(value) => {
          setSkill(value);
          setError(null);
        }}
      />
      <div className="grid gap-3 sm:grid-cols-[8rem_10rem_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <Label htmlFor="practice-minutes">Minutos</Label>
          <Input
            id="practice-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={600}
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              setError(null);
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="practice-date">Dia</Label>
          <Input
            id="practice-date"
            type="date"
            min={DATE_MIN}
            max={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setError(null);
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="practice-note">Nota (opcional)</Label>
          <Input
            id="practice-note"
            maxLength={300}
            placeholder="Podcast, série, conversa…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>
      <QuickMinutes value={minutes} onPick={setMinutes} />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={save.isPending}>
        <Plus aria-hidden /> {save.isPending ? 'Salvando…' : 'Registrar'}
      </Button>
    </form>
  );
}
