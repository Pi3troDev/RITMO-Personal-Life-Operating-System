import { habitInputSchema, type Habit, type HabitTargetType, type PaletteColor } from '@ritmo/shared';
import { ArrowLeft, Pause, Play, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ColorPicker } from '@/components/shared/color-picker';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAreas } from '@/features/areas/api';
import { WEEKDAY_SHORT } from '@/lib/dates';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useDeleteHabit, useSaveHabit } from './api';
import { HABIT_ICONS } from './icons';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const PRESETS = [
  { label: 'Todos os dias', days: EVERY_DAY },
  { label: 'Dias úteis', days: [1, 2, 3, 4, 5] },
  { label: 'Fim de semana', days: [0, 6] },
];
const TYPES: { value: HabitTargetType; label: string }[] = [
  { value: 'check', label: 'Só marcar' },
  { value: 'quantity', label: 'Quantidade' },
  { value: 'duration', label: 'Tempo' },
];

const CHIP = 'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors';
const CHIP_ON = 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_24%,transparent)]';

/** Cria (sem `habit`) ou edita um hábito. Montado só quando aberto, então começa sempre limpo. */
export function HabitDialog({
  habit,
  onClose,
  onCreated,
}: {
  habit: Habit | null;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? 'book');
  const [color, setColor] = useState<PaletteColor>(habit?.color ?? 'jade');
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? EVERY_DAY);
  const [type, setType] = useState<HabitTargetType>(habit?.targetType ?? 'check');
  const [amount, setAmount] = useState(String(habit?.targetValue ?? ''));
  const [unit, setUnit] = useState(habit?.targetUnit ?? '');
  const [time, setTime] = useState(habit?.suggestedTime ?? '');
  const [areaId, setAreaId] = useState(habit?.areaId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { data: areas } = useAreas();
  const save = useSaveHabit();
  const remove = useDeleteHabit();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  function submit(event: FormEvent | null, status = habit?.status ?? 'active') {
    event?.preventDefault();
    const parsed = habitInputSchema.safeParse({
      name,
      icon,
      color,
      weekdays,
      targetType: type,
      targetValue: type === 'check' || amount.trim() === '' ? null : Number(amount),
      targetUnit: type === 'check' ? null : type === 'duration' ? 'min' : unit.trim() || null,
      suggestedTime: time || null,
      areaId: areaId || null,
      notes: habit?.notes ?? null,
      status,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    if (type !== 'check' && !parsed.data.targetValue) {
      setError('Informe quanto por dia.');
      return;
    }
    save.mutate(
      { id: habit?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(habit ? 'Hábito salvo.' : 'Hábito criado.');
          if (!habit) onCreated?.();
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {/* `flex` no lugar de `grid` para a barra do topo poder ficar presa durante a rolagem. */}
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] flex-col overflow-y-auto sm:max-w-lg"
        style={paletteTone(color)}
      >
        <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex items-center gap-3 bg-popover px-4 py-3">
          <Button type="button" variant="outline" size="icon" aria-label="Voltar" onClick={onClose}>
            <ArrowLeft aria-hidden />
          </Button>
          <DialogTitle>{habit ? 'Editar hábito' : 'Novo hábito'}</DialogTitle>
        </div>
        <DialogDescription>Comece pequeno: algo que caiba até nos dias difíceis.</DialogDescription>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="habit-name">Nome</Label>
            <Input
              id="habit-name"
              autoFocus={!habit}
              value={name}
              maxLength={80}
              placeholder="Ler antes de dormir"
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Ícone</legend>
            <div className="grid grid-cols-8 gap-1.5">
              {Object.entries(HABIT_ICONS).map(([key, { icon: Icon, label }]) => (
                <label key={key} title={label}>
                  <input type="radio" name="habit-icon" className="peer sr-only" checked={icon === key} onChange={() => setIcon(key)} />
                  <span className="flex aspect-square cursor-pointer items-center justify-center rounded-xl border border-border text-muted-foreground peer-checked:border-[var(--tone)] peer-checked:bg-[color-mix(in_oklab,var(--tone)_24%,transparent)] peer-checked:text-[var(--tone)] peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="sr-only">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="mb-2 text-sm font-medium">Cor</p>
            <ColorPicker value={color} onChange={setColor} />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Em quais dias</legend>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={preset.days.join() === weekdays.join()}
                  onClick={() => setWeekdays(preset.days)}
                  className={cn(CHIP, preset.days.join() === weekdays.join() && CHIP_ON)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_SHORT.map((label, day) => {
                const on = weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setError(null);
                      setWeekdays(on ? weekdays.filter((d) => d !== day) : [...weekdays, day].sort());
                    }}
                    className={cn('h-9 rounded-lg border text-xs font-medium', on ? CHIP_ON : 'text-muted-foreground')}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Como marcar</legend>
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={type === option.value}
                  onClick={() => {
                    setType(option.value);
                    setError(null);
                  }}
                  className={cn(CHIP, type === option.value && CHIP_ON)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {type !== 'check' ? (
              <div className="mt-2 flex items-center gap-2">
                <Input
                  aria-label="Quanto por dia"
                  inputMode="numeric"
                  className="w-24"
                  placeholder={type === 'duration' ? '30' : '8'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                />
                {type === 'duration' ? (
                  <span className="text-sm text-muted-foreground">minutos por dia</span>
                ) : (
                  <Input aria-label="O que se conta" className="w-40" maxLength={20} placeholder="copos, páginas…" value={unit} onChange={(e) => setUnit(e.target.value)} />
                )}
              </div>
            ) : null}
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="habit-time">Horário (opcional)</Label>
              <Input id="habit-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="habit-area">Área (opcional)</Label>
              <select
                id="habit-area"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-popover px-2 text-sm"
              >
                <option value="">Sem área</option>
                {areas?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {habit ? (
            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button type="button" variant="outline" size="sm" onClick={() => submit(null, habit.status === 'active' ? 'paused' : 'active')}>
                {habit.status === 'active' ? <Pause aria-hidden /> : <Play aria-hidden />}
                {habit.status === 'active' ? 'Pausar' : 'Retomar'}
              </Button>
              <Button
                type="button"
                variant={confirming ? 'destructive' : 'ghost'}
                size="sm"
                onClick={() =>
                  confirming
                    ? remove.mutate(habit.id, { onSuccess: onClose, onError: fail })
                    : setConfirming(true)
                }
              >
                <Trash2 aria-hidden />
                {confirming ? 'Excluir com todos os registros' : 'Excluir'}
              </Button>
            </div>
          ) : null}

          <DialogFooter className="sticky -bottom-4 bg-popover">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Salvando…' : habit ? 'Salvar' : 'Criar hábito'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
