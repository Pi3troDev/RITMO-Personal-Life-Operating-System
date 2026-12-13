import type { ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Uma marca de gráfico com o detalhe ao passar o mouse ou focar pelo teclado. */
export function Mark({
  label,
  className,
  style,
  children,
  onClick,
  pressed,
}: {
  label: string;
  className?: string;
  style?: React.CSSProperties;
  children?: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={pressed}
          className={className}
          style={style}
          onClick={onClick}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
