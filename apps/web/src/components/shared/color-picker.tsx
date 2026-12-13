import { PALETTE_COLORS, type PaletteColor } from '@ritmo/shared';
import { Check } from 'lucide-react';
import { useId } from 'react';
import { cn } from '@/lib/utils';
import { PALETTE, paletteTone } from './palette';

/** As 8 cores da paleta, como um grupo de opções (setas do teclado trocam a cor). */
export function ColorPicker({
  value,
  onChange,
  small,
}: {
  value: PaletteColor;
  onChange: (color: PaletteColor) => void;
  small?: boolean;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label="Cor" className={cn('flex flex-wrap', small ? 'gap-1.5' : 'gap-2.5')}>
      {PALETTE_COLORS.map((option) => (
        <label key={option} style={paletteTone(option)} title={PALETTE[option].label}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
            className="peer sr-only"
          />
          <span
            className={cn(
              'flex cursor-pointer items-center justify-center rounded-full bg-[var(--tone)] ring-offset-2 ring-offset-popover transition-transform hover:scale-110 peer-checked:ring-2 peer-checked:ring-[var(--tone)] peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
              small ? 'size-5' : 'size-8',
            )}
          >
            {value === option ? <Check className={cn('text-white', small ? 'size-3' : 'size-4')} aria-hidden /> : null}
          </span>
          <span className="sr-only">{PALETTE[option].label}</span>
        </label>
      ))}
    </div>
  );
}
