import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * A marca do RITMO em vetor, traçada sobre a arte original (mesmas coordenadas em pixels).
 * O "R" e o nome usam `currentColor`, então acompanham o tema; só as barras têm cor própria.
 * No tema claro o verde é um pouco mais fechado, para não sumir sobre o fundo claro.
 */

/** Símbolo: o "R" com as três barras. Decorativo — quem usa fornece o nome acessível. */
export function RitmoSymbol({ className }: { className?: string }) {
  const gradient = useId();
  return (
    <svg
      viewBox="448.9 319.4 344.7 319.3"
      className={cn(
        '[--brand-bar-bottom:#04a869] [--brand-bar-top:#14c78a] dark:[--brand-bar-bottom:#09da87] dark:[--brand-bar-top:#36ebac]',
        className,
      )}
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradient}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="461"
          x2="0"
          y2="626"
        >
          <stop style={{ stopColor: 'var(--brand-bar-top)' }} />
          <stop offset="1" style={{ stopColor: 'var(--brand-bar-bottom)' }} />
        </linearGradient>
      </defs>
      <path
        fill="currentColor"
        d="M468.6 319.4H683C737 319.4 776.8 362 776.8 419C776.8 462 752 495 709.3 512.5L793 637.3Q793.8 638.7 792 638.7H729.5Q726 638.7 724.5 636.5L605 458.6Q604.3 457 606.5 457H682C702 457 716.5 440 716.5 419C716.5 397 701 380 681 380H522.5Z"
      />
      <path
        fill={`url(#${gradient})`}
        d="M448.9 563C448.9 558 450.5 554.8 453.5 552.4L474 538.4C475.6 537.2 477.5 536.4 479.5 536.4C483 536.4 485.3 539.2 485.3 543V621C485.3 624 483 626.1 480 626.1H454C451 626.1 448.9 624 448.9 621ZM503.8 519.5C503.8 516 505.3 514 508 512.3L529 497.8C530.8 496.6 532.5 496.2 534.5 496.2C538 496.2 540.4 499 540.4 503V621C540.4 624 538 626.1 535 626.1H509C506 626.1 503.8 624 503.8 621ZM558.8 480.5C558.8 476 560.3 474 563 472.1L577.5 462.6C579.5 461.3 582 461 585 461C591 461 595.3 464.8 595.3 470.5V621C595.3 624 593 626.1 590 626.1H564C561 626.1 558.8 624 558.8 621Z"
      />
    </svg>
  );
}

/** O nome "RITMO" no desenho de letras da logo. */
export function RitmoWordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="201.7 713 845.4 141"
      className={className}
      fill="currentColor"
      role="img"
      aria-label="RITMO"
      focusable="false"
    >
      <path d="M202 715.3H316C342 715.3 358 735 358 759C358 785 342 801 317.9 804.5L364.7 851H323.5L276.5 804.5H233.9V851H201.7V777.5H312.5C321.5 777.3 327.6 770 327.6 760.5C327.6 750.5 321 743 311.5 743H202Z" />
      <path d="M406.4 715.3H437.8V851H406.4Z" />
      <path d="M481.4 715.3H618V743H564V851H532.6V743H481.4Z" />
      <path d="M663.6 715.3H691.5L752 778L812.5 715.3H841.6V851H810V763.5L752 820.5L694.5 764V851H663.6Z" />
      <path
        fillRule="evenodd"
        d="M964 713C1013 713 1047.1 742 1047.1 784C1047.1 826 1013 854 965 854C915 854 881.7 826 881.7 784C881.7 742 915 713 964 713ZM964.5 740.8C932 740.8 911 758 911 783.5C911 809 933 826 964.5 826C996.5 826 1017.6 809 1017.6 783.5C1017.6 758 996.5 740.8 964.5 740.8Z"
      />
    </svg>
  );
}
