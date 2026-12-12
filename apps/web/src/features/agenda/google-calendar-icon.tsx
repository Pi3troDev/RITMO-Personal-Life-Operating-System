import { cn } from '@/lib/utils';

/** Azul do Google Calendar, usado para destacar os eventos que vêm de lá. */
export const GOOGLE_CALENDAR_BLUE = '#4285F4';

/** Ícone do Google Calendar (desenho próprio em SVG, só decorativo). */
export function GoogleCalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn('size-4 shrink-0', className)}>
      <rect x="6" y="6" width="36" height="36" rx="4" fill="#fff" />
      <path d="M10 6h28a4 4 0 0 1 4 4v4H6v-4a4 4 0 0 1 4-4z" fill="#4285F4" />
      <rect x="38" y="14" width="4" height="18" fill="#FBBC04" />
      <path d="M6 38h26v4H10a4 4 0 0 1-4-4z" fill="#34A853" />
      <path d="M32 42l10-10v6a4 4 0 0 1-4 4z" fill="#EA4335" />
      <path d="M6 14h4v24H6z" fill="#1967D2" />
      <text
        x="24"
        y="34"
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="17"
        fontWeight="700"
        fill="#4285F4"
      >
        31
      </text>
    </svg>
  );
}
