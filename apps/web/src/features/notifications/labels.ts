import type { Notification, NotificationType } from '@ritmo/shared';
import { format } from 'date-fns';
import { CalendarDays, Compass, Languages, ListTodo, PiggyBank, Repeat, Wallet, type LucideIcon } from 'lucide-react';
import { fromDateKey } from '@/lib/dates';

/** Como cada tipo aparece na tela e para onde o aviso leva. A ordem é a da tela. */
export const TYPE_INFO: Record<
  NotificationType,
  { label: string; hint: string; link: string; icon: LucideIcon }
> = {
  task: { label: 'Tarefas', hint: 'Atrasadas e com prazo hoje.', link: '/tarefas', icon: ListTodo },
  event: { label: 'Compromissos', hint: 'O que vem hoje e amanhã.', link: '/agenda', icon: CalendarDays },
  english: { label: 'Aula de inglês', hint: 'Aulas na agenda, hoje e amanhã.', link: '/ingles', icon: Languages },
  habit: { label: 'Hábitos', hint: 'Previstos para hoje e sem registro.', link: '/habitos', icon: Repeat },
  bill: { label: 'Contas fixas', hint: 'Do mês e ainda não lançadas.', link: '/financas', icon: Wallet },
  goal: { label: 'Prazos de objetivos', hint: 'Até 7 dias antes da data.', link: '/objetivos', icon: Compass },
  finance_goal: { label: 'Metas financeiras', hint: 'Até 30 dias antes do prazo.', link: '/financas', icon: PiggyBank },
};

export const TYPE_ORDER = Object.keys(TYPE_INFO) as NotificationType[];

/** A linha de apoio do aviso: quando é e se já passou. */
export function describeWhen(notice: Notification, today: string): string {
  const isToday = notice.date === today;
  const day = isToday ? 'hoje' : format(fromDateKey(notice.date), 'dd/MM');
  switch (notice.type) {
    case 'task':
      return notice.overdue ? `Atrasada desde ${day}` : 'Vence hoje';
    case 'habit':
      return 'Pendente hoje';
    case 'bill':
      if (notice.overdue) return `Venceu em ${day}`;
      return isToday ? 'Vence hoje' : `Vence em ${day}`;
    case 'goal':
    case 'finance_goal':
      return notice.overdue ? `Prazo vencido em ${day}` : `Prazo: ${day}`;
    case 'event':
    case 'english': {
      const when = isToday ? 'Hoje' : 'Amanhã';
      return notice.time ? `${when}, ${notice.time}` : `${when}, o dia todo`;
    }
  }
}
