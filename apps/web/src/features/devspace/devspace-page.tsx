import { Briefcase, Bug, Lightbulb, Network, Sparkles, GitBranch, Globe } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/shared/page-header';
import { RowsSkeleton } from '@/components/shared/states';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import { BugsView } from './bugs-view';
import { IdeasView } from './ideas-view';
import { JobsView } from './jobs-view';
import { GithubView } from './github-view';
import { PortfolioView } from './portfolio-view';
import { SkillsView } from './skills-view';

/** O editor de quadros é pesado: só é baixado quando a aba é aberta. */
const BoardsView = lazy(() =>
  import('@/features/boards/boards-view').then((m) => ({ default: m.BoardsView })),
);

type View = 'habilidades' | 'bugs' | 'quadros' | 'ideias' | 'vagas' | 'github' | 'portfolio';

const VIEWS: ViewTab<View>[] = [
  {
    value: 'habilidades',
    label: 'Habilidades',
    hint: 'Seu mapa',
    icon: Sparkles,
    tone: 'var(--primary)',
    to: '/dev',
  },
  {
    value: 'bugs',
    label: 'Bugs',
    hint: 'O diário',
    icon: Bug,
    tone: 'var(--coral)',
    to: '/dev?aba=bugs',
  },
  {
    value: 'quadros',
    label: 'Quadros',
    hint: 'Fluxos e telas',
    icon: Network,
    tone: 'var(--sky)',
    to: '/dev?aba=quadros',
  },
  {
    value: 'ideias',
    label: 'Ideias',
    hint: 'O que construir',
    icon: Lightbulb,
    tone: 'var(--amber)',
    to: '/dev?aba=ideias',
  },
  {
    value: 'vagas',
    label: 'Vagas',
    hint: 'Candidaturas',
    icon: Briefcase,
    tone: 'var(--violet)',
    to: '/dev?aba=vagas',
  },
  {
    value: 'github',
    label: 'GitHub',
    hint: 'Seus repositórios',
    icon: GitBranch,
    tone: 'var(--primary)',
    to: '/dev?aba=github',
  },
  {
    value: 'portfolio',
    label: 'Portfólio',
    hint: 'Sua página',
    icon: Globe,
    tone: 'var(--sky)',
    to: '/dev?aba=portfolio',
  },
];

export function DevSpacePage() {
  const [params] = useSearchParams();
  const view: View = VIEWS.find((v) => v.value === params.get('aba'))?.value ?? 'habilidades';

  return (
    <>
      <PageHeader
        title="Dev Space"
        description="O que você sabe, o que já resolveu e o que quer construir."
      />
      {/* Sete abas: duas linhas quando há largura. */}
      <div className="mb-6 xl:[&>nav]:grid-cols-4">
        <ViewTabs label="Seções do Dev Space" views={VIEWS} current={view} />
      </div>
      {view === 'bugs' ? (
        <BugsView />
      ) : view === 'quadros' ? (
        <Suspense fallback={<RowsSkeleton rows={3} />}>
          <BoardsView />
        </Suspense>
      ) : view === 'ideias' ? (
        <IdeasView />
      ) : view === 'vagas' ? (
        <JobsView />
      ) : view === 'github' ? (
        <GithubView />
      ) : view === 'portfolio' ? (
        <PortfolioView />
      ) : (
        <SkillsView />
      )}
    </>
  );
}
