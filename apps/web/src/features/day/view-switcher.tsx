import { CalendarDays, CalendarRange, Sun } from 'lucide-react';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';

export type DayView = 'hoje' | 'semana' | 'mes';

const VIEWS: ViewTab<DayView>[] = [
  { value: 'hoje', label: 'Hoje', hint: 'O que fazer agora', icon: Sun, tone: 'var(--amber)', to: '/meu-dia' },
  { value: 'semana', label: 'Semana', hint: 'Seu ritmo dia a dia', icon: CalendarRange, tone: 'var(--primary)', to: '/meu-dia?visao=semana' },
  { value: 'mes', label: 'Mês', hint: 'Calendário e humor', icon: CalendarDays, tone: 'var(--violet)', to: '/meu-dia?visao=mes' },
];

/** As três visões do Meu Dia. */
export function ViewSwitcher({ current }: { current: DayView }) {
  return <ViewTabs label="Visões do Meu Dia" views={VIEWS} current={current} />;
}
