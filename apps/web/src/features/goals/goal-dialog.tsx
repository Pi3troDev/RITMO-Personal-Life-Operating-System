import {
  GOAL_CATEGORIES,
  GOAL_CATEGORY_LABELS,
  goalInputSchema,
  type Goal,
  type GoalCategory,
  type GoalInput,
  type PaletteColor,
} from '@ritmo/shared';
import { ArrowLeft, Pause, Play, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ColorPicker } from '@/components/shared/color-picker';
import { paletteTone } from '@/components/shared/palette';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useHabits } from '@/features/habits/api';
import { parseCurrencyToCents } from '@/lib/format';
import { errorMessage } from '@/lib/http';
import { cn } from '@/lib/utils';
import { useDeleteGoal, useSaveGoal } from './api';
import { GOAL_ICONS } from './icons';

type Measure = 'steps' | 'count' | 'money' | 'manual';

const MEASURES: { value: Measure; label: string; hint: string }[] = [
  { value: 'steps', label: 'Por etapas', hint: 'Cada marco concluído avança.' },
  { value: 'count', label: 'Por quantidade', hint: 'Livros, aulas, quilômetros.' },
  { value: 'money', label: 'Por dinheiro', hint: 'Quanto você já guardou.' },
  { value: 'manual', label: 'Eu informo', hint: 'Você arrasta a porcentagem.' },
];

const CHIP = 'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors';
const CHIP_ON = 'border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_24%,transparent)]';

function measureOf(start: Partial<GoalInput>): Measure {
  if (start.progressMode === 'manual') return 'manual';
  if (start.progressMode !== 'metric') return 'steps';
  return start.metric?.kind === 'money' ? 'money' : 'count';
}

/**
 * Cria (sem `goal`; `draft` vem de uma sugestão) ou edita um objetivo. Montado só quando aberto,
 * então começa sempre limpo.
 */
export function GoalDialog({
  goal,
  draft,
  onClose,
  onSaved,
  onDeleted,
}: {
  goal: Goal | null;
  draft?: GoalInput;
  onClose: () => void;
  onSaved?: (goal: Goal) => void;
  onDeleted?: () => void;
}) {
  const start: Partial<GoalInput> = goal ?? draft ?? {};
  const [name, setName] = useState(start.name ?? '');
  const [why, setWhy] = useState(start.description ?? '');
  const [icon, setIcon] = useState(start.icon ?? 'target');
  const [color, setColor] = useState<PaletteColor>(start.color ?? 'violet');
  const [category, setCategory] = useState<GoalCategory>(start.category ?? 'personal');
  const [measure, setMeasure] = useState<Measure>(measureOf(start));
  const [amount, setAmount] = useState(() => {
    const metric = start.metric;
    if (!metric) return '';
    return metric.kind === 'money'
      ? (metric.target / 100).toFixed(2).replace('.', ',')
      : String(metric.target);
  });
  const [unit, setUnit] = useState(start.metric?.unit ?? '');
  const [deadline, setDeadline] = useState(start.targetDate ?? '');
  const [steps, setSteps] = useState(draft?.milestones?.map((m) => m.title).join('\n') ?? '');
  const [habitIds, setHabitIds] = useState<string[]>(goal?.habitIds ?? []);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { data: habits } = useHabits();
  const save = useSaveGoal();
  const remove = useDeleteGoal();
  const fail = (e: unknown) => toast.error(errorMessage(e));

  function submit(event: FormEvent | null, status = goal?.status ?? 'active') {
    event?.preventDefault();
    let metric: GoalInput['metric'] = null;
    if (measure === 'count' || measure === 'money') {
      const target =
        measure === 'money' ? parseCurrencyToCents(amount) : Number(amount.replace(',', '.'));
      if (!target || !(target > 0)) {
        setError(
          measure === 'money' ? 'Informe quanto quer guardar.' : 'Informe a quantidade a alcançar.',
        );
        return;
      }
      metric = { kind: measure, target, unit: measure === 'money' ? '' : unit.trim() };
    }
    const parsed = goalInputSchema.safeParse({
      name,
      description: why.trim() || null,
      category,
      color,
      icon,
      areaId: goal?.areaId ?? null,
      targetDate: deadline || null,
      progressMode: metric ? 'metric' : measure === 'manual' ? 'manual' : 'milestones',
      metric,
      status,
      habitIds,
      milestones:
        !goal && measure === 'steps'
          ? steps
              .split('\n')
              .map((line) => ({ title: line.trim() }))
              .filter((s) => s.title)
          : undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.');
      return;
    }
    save.mutate(
      { id: goal?.id, input: parsed.data },
      {
        onSuccess: (saved) => {
          toast.success(goal ? 'Objetivo salvo.' : 'Objetivo criado.');
          onSaved?.(saved);
          onClose();
        },
        onError: fail,
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] flex-col overflow-y-auto sm:max-w-lg"
        style={paletteTone(color)}
      >
        <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex items-center gap-3 bg-popover px-4 py-3">
          <Button type="button" variant="outline" size="icon" aria-label="Voltar" onClick={onClose}>
            <ArrowLeft aria-hidden />
          </Button>
          <DialogTitle>{goal ? 'Editar objetivo' : 'Novo objetivo'}</DialogTitle>
        </div>
        <DialogDescription>Um resultado que você quer ver acontecer.</DialogDescription>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Nome</Label>
            <Input
              id="goal-name"
              autoFocus={!goal}
              value={name}
              maxLength={120}
              placeholder="Conhecer o Japão"
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-why">Por que isso importa? (opcional)</Label>
            <Textarea
              id="goal-why"
              rows={2}
              maxLength={2000}
              value={why}
              onChange={(e) => setWhy(e.target.value)}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Ícone</legend>
            <div className="grid grid-cols-8 gap-1.5">
              {Object.entries(GOAL_ICONS).map(([key, { icon: Icon, label }]) => (
                <label key={key} title={label}>
                  <input
                    type="radio"
                    name="goal-icon"
                    className="peer sr-only"
                    checked={icon === key}
                    onChange={() => setIcon(key)}
                  />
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
            <legend className="mb-2 text-sm font-medium">Área da vida</legend>
            <div className="flex flex-wrap gap-1.5">
              {GOAL_CATEGORIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={category === value}
                  onClick={() => setCategory(value)}
                  className={cn(CHIP, category === value && CHIP_ON)}
                >
                  {GOAL_CATEGORY_LABELS[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Como acompanhar</legend>
            <div className="grid grid-cols-2 gap-1.5">
              {MEASURES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={measure === option.value}
                  onClick={() => {
                    setMeasure(option.value);
                    setError(null);
                  }}
                  className={cn(
                    'rounded-xl border p-2.5 text-left',
                    measure === option.value && CHIP_ON,
                  )}
                >
                  <span className="block text-sm font-medium">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.hint}</span>
                </button>
              ))}
            </div>
            {measure === 'count' || measure === 'money' ? (
              <div className="mt-2 flex items-center gap-2">
                <Input
                  aria-label={measure === 'money' ? 'Quanto quer guardar' : 'Quantidade a alcançar'}
                  inputMode="decimal"
                  className="w-32"
                  placeholder={measure === 'money' ? '5000,00' : '12'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                {measure === 'count' ? (
                  <Input
                    aria-label="O que se conta"
                    className="w-40"
                    maxLength={20}
                    placeholder="livros, km…"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                ) : (
                  <span className="text-sm text-muted-foreground">reais</span>
                )}
              </div>
            ) : null}
            {measure === 'steps' && !goal ? (
              <div className="mt-2 space-y-1.5">
                <Label htmlFor="goal-steps">Primeiros marcos, um por linha (opcional)</Label>
                <Textarea
                  id="goal-steps"
                  rows={3}
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                />
              </div>
            ) : null}
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="goal-deadline">Prazo (opcional)</Label>
            <Input
              id="goal-deadline"
              type="date"
              className="w-48"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          {habits && habits.length > 0 ? (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Hábitos que ajudam (opcional)</legend>
              <div className="flex flex-wrap gap-1.5">
                {habits.map((habit) => {
                  const on = habitIds.includes(habit.id);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setHabitIds(
                          on ? habitIds.filter((id) => id !== habit.id) : [...habitIds, habit.id],
                        )
                      }
                      className={cn(CHIP, on && CHIP_ON)}
                    >
                      {habit.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {goal ? (
            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => submit(null, goal.status === 'active' ? 'paused' : 'active')}
              >
                {goal.status === 'active' ? <Pause aria-hidden /> : <Play aria-hidden />}
                {goal.status === 'active' ? 'Pausar' : 'Retomar'}
              </Button>
              <Button
                type="button"
                variant={confirming ? 'destructive' : 'ghost'}
                size="sm"
                onClick={() =>
                  confirming
                    ? remove.mutate(goal.id, {
                        onSuccess: () => {
                          onClose();
                          onDeleted?.();
                        },
                        onError: fail,
                      })
                    : setConfirming(true)
                }
              >
                <Trash2 aria-hidden />
                {confirming ? 'Excluir o objetivo e os marcos' : 'Excluir'}
              </Button>
            </div>
          ) : null}

          <DialogFooter className="sticky -bottom-4 bg-popover">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Salvando…' : goal ? 'Salvar' : 'Criar objetivo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
