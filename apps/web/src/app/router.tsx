import { createBrowserRouter, Navigate } from 'react-router';
import { AppShell } from './shell/app-shell';
import { ALL_NAV_ITEMS, HOME_PATH } from './navigation';
import { GuestOnly, RequireAuth } from './guards';
import { ComingSoonPage } from './coming-soon';
import { RouteError } from './route-error';

const pages = {
  '/insights': () => import('@/features/insights/insights-page').then((m) => ({ Component: m.InsightsPage })),
  '/agenda': () => import('@/features/agenda/agenda-page').then((m) => ({ Component: m.AgendaPage })),
  '/projetos': () => import('@/features/projects/projects-page').then((m) => ({ Component: m.ProjectsPage })),
  '/meu-dia': () => import('@/features/day/day-page').then((m) => ({ Component: m.DayPage })),
  '/tarefas': () => import('@/features/tasks/tasks-page').then((m) => ({ Component: m.TasksPage })),
  '/habitos': () => import('@/features/habits/habits-page').then((m) => ({ Component: m.HabitsPage })),
  '/objetivos': () => import('@/features/goals/goals-page').then((m) => ({ Component: m.GoalsPage })),
  '/sonhos': () => import('@/features/dreams/dreams-page').then((m) => ({ Component: m.DreamsPage })),
  '/estudos': () => import('@/features/studies/studies-page').then((m) => ({ Component: m.StudiesPage })),
  '/dev': () => import('@/features/devspace/devspace-page').then((m) => ({ Component: m.DevSpacePage })),
  '/ingles': () => import('@/features/english/english-page').then((m) => ({ Component: m.EnglishPage })),
  '/leitura': () => import('@/features/reading/reading-page').then((m) => ({ Component: m.ReadingPage })),
  '/saude': () => import('@/features/health/health-page').then((m) => ({ Component: m.HealthPage })),
  '/espiritualidade': () =>
    import('@/features/spiritual/spiritual-page').then((m) => ({ Component: m.SpiritualPage })),
  '/configuracoes': () => import('@/features/profile/profile-page').then((m) => ({ Component: m.ProfilePage })),
  '/financas': () => import('@/features/finance/finance-page').then((m) => ({ Component: m.FinancePage })),
  '/revisoes': () => import('@/features/reviews/reviews-page').then((m) => ({ Component: m.ReviewsPage })),
} as const;

const moduleRoutes = ALL_NAV_ITEMS.map((item) => {
  const lazy = (pages as Record<string, (typeof pages)[keyof typeof pages] | undefined>)[item.path];
  return lazy && item.ready
    ? { path: item.path.slice(1), lazy }
    : { path: item.path.slice(1), element: <ComingSoonPage item={item} /> };
});

export const router = createBrowserRouter([
  {
    path: '/p/:slug',
    errorElement: <RouteError />,
    lazy: () =>
      import('@/features/portfolio/public-page').then((m) => ({ Component: m.PublicPortfolioPage })),
  },
  {
    element: <GuestOnly />,
    children: [
      {
        path: '/entrar',
        lazy: () => import('@/features/auth/auth-page').then((m) => ({ Component: m.LoginPage })),
      },
      {
        path: '/cadastro',
        lazy: () => import('@/features/auth/auth-page').then((m) => ({ Component: m.RegisterPage })),
      },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to={HOME_PATH} replace /> },
          ...moduleRoutes,
          {
            path: 'projetos/:id',
            lazy: () =>
              import('@/features/projects/project-detail-page').then((m) => ({
                Component: m.ProjectDetailPage,
              })),
          },
          { path: '*', element: <Navigate to={HOME_PATH} replace /> },
        ],
      },
    ],
  },
]);
