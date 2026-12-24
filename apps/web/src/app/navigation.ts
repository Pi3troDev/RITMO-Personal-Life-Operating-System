import { DEMO_MODE } from '@/lib/env';
import {
  BookOpen,
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  Code,
  Compass,
  Dumbbell,
  FolderKanban,
  GraduationCap,
  Languages,
  ListTodo,
  NotebookPen,
  Repeat,
  Sparkles,
  Sun,
  Wallet,
  BookHeart,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Development phase (see PROJECT.md) in which the module becomes functional. */
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  description: string;
  /** Whether the screen is already built in this build. */
  ready: boolean;
}

export type Tone = 'primary' | 'violet' | 'sky' | 'coral' | 'amber';

/** Cor de cada grupo do menu (tokens de tokens.css), usada só no quadrado do ícone. */
export const TONE_VAR: Record<Tone, string> = {
  primary: 'var(--primary)',
  violet: 'var(--violet)',
  sky: 'var(--sky)',
  coral: 'var(--coral)',
  amber: 'var(--amber)',
};

export interface NavGroup {
  label: string;
  tone: Tone;
  items: NavItem[];
}

const RAW_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Execução',
    tone: 'primary',
    items: [
      { path: '/meu-dia', label: 'Meu Dia', icon: Sun, phase: 2, ready: true, description: 'O painel de execução do seu dia.' },
      { path: '/agenda', label: 'Agenda', icon: CalendarDays, phase: 2, ready: true, description: 'Dia, semana e mês, com compromissos, recorrência e detecção de conflitos.' },
      { path: '/tarefas', label: 'Tarefas', icon: ListTodo, phase: 2, ready: true, description: 'Lista, Kanban e visões por prazo.' },
      { path: '/projetos', label: 'Projetos', icon: FolderKanban, phase: 2, ready: true, description: 'Agrupe tarefas em projetos e acompanhe o andamento.' },
    ],
  },
  {
    label: 'Direção',
    tone: 'violet',
    items: [
      { path: '/objetivos', label: 'Objetivos', icon: Compass, phase: 3, ready: true, description: 'Transforme o que você quer construir em marcos e hábitos.' },
      { path: '/habitos', label: 'Hábitos', icon: Repeat, phase: 3, ready: true, description: 'Consistência sustentável, sem punição.' },
      { path: '/sonhos', label: 'Sonhos', icon: Sparkles, phase: 3, ready: true, description: 'O mural com as fotos do que você quer viver.' },
    ],
  },
  {
    label: 'Desenvolvimento',
    tone: 'sky',
    items: [
      { path: '/estudos', label: 'Estudos', icon: GraduationCap, phase: 3, ready: true, description: 'O que estudar, sessões com cronômetro e metas semanais.' },
      { path: '/dev', label: 'Dev Space', icon: Code, phase: 3, ready: true, description: 'Habilidades, diário de bugs, quadros, ideias e vagas.' },
      { path: '/ingles', label: 'Inglês', icon: Languages, phase: 3, ready: true, description: 'Vocabulário, frases e prática de listening, reading, speaking e writing.' },
      { path: '/leitura', label: 'Leitura', icon: BookOpen, phase: 3, ready: true,  description: 'Sua biblioteca pessoal, progresso e citações.' },
    ],
  },
  {
    label: 'Vida',
    tone: 'coral',
    items: [
      { path: '/saude', label: 'Saúde', icon: Dumbbell, phase: 3, ready: true, description: 'Treinos, caminhadas, água, sono e refeições.' },
      { path: '/espiritualidade', label: 'Espiritualidade', icon: BookHeart, phase: 3, ready: true, description: 'Devocional, leituras, reflexões e orações.' },
      { path: '/financas', label: 'Finanças', icon: Wallet, phase: 4, ready: true, description: 'Saldo, lançamentos, planejamento, investimentos e metas.' },
    ],
  },
  {
    label: 'Reflexão',
    tone: 'amber',
    items: [
      { path: '/revisoes', label: 'Revisões', icon: NotebookPen, phase: 5, ready: false, description: 'Revisão semanal e mensal com os números da sua vida.' },
      { path: '/insights', label: 'Insights', icon: ChartNoAxesColumn, phase: 5, ready: false, description: 'Padrões calculados a partir dos seus próprios dados.' },
    ],
  },
];

const RAW_SYSTEM_ITEMS: NavItem[] = [
  { path: '/notificacoes', label: 'Notificações', icon: Bell, phase: 6, ready: false, description: 'Lembretes, prazos e alertas que você escolhe receber.' },
  { path: '/configuracoes', label: 'Perfil', icon: UserRound, phase: 1, ready: true, description: 'Seus dados, sua semana, tema e senha.' },
];

/**
 * Módulos que a API Spring já oferece. Os demais ficam como "em breve" até o backend ganhar os
 * endpoints deles. No modo demonstração (API simulada no navegador) todas as telas funcionam.
 */
const BACKEND_READY_PATHS: ReadonlySet<string> = new Set([
  '/meu-dia',
  '/tarefas',
  '/agenda',
  '/habitos',
  '/objetivos',
  '/financas',
  '/sonhos',
  '/estudos',
  '/dev',
  '/ingles',
  '/leitura',
  '/saude',
  '/espiritualidade',
  '/projetos',
  '/configuracoes',
]);

const availability = (item: NavItem): NavItem => ({
  ...item,
  ready: item.ready && (DEMO_MODE || BACKEND_READY_PATHS.has(item.path)),
});

export const NAV_GROUPS: NavGroup[] = RAW_NAV_GROUPS.map((group) => ({
  ...group,
  items: group.items.map(availability),
}));

export const SYSTEM_ITEMS: NavItem[] = RAW_SYSTEM_ITEMS.map(availability);

export const ALL_NAV_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...SYSTEM_ITEMS];

/** Página inicial depois do login. */
export const HOME_PATH = '/meu-dia';

/** Destinations that get a slot in the mobile bottom bar; everything else lives under "Mais". */
export const MOBILE_TAB_PATHS = ['/meu-dia', '/tarefas', '/habitos'] as const;
