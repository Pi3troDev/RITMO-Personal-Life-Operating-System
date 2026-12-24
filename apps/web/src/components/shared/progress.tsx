import { cn } from '@/lib/utils';

interface ProgressBarProps {
  /** 0–100 */
  value: number;
  className?: string;
  /** CSS colour value; defaults to the accent. */
  color?: string;
  label?: string;
}

export function ProgressBar({ value, className, color, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.1]', className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-[var(--duration-slow)] ease-out"
        style={{
          width: `${clamped}%`,
          background: color ?? 'var(--primary)',
        }}
      />
    </div>
  );
}

interface ProgressRingProps {
  /** 0–1 */
  value: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
  label: string;
  /** CSS colour value; defaults to the accent. */
  color?: string;
}

/** Circular progress. Describes what was done; it never grades the day. */
export function ProgressRing({ value, size = 64, stroke = 5, className, children, label, color }: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-foreground/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={color ?? 'var(--primary)'}
          className="transition-[stroke-dashoffset] duration-[var(--duration-slow)] ease-out"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold tabular">
        {children}
      </span>
    </div>
  );
}
