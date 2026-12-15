/**
 * Dev Space no modo demonstração: dados de exemplo. Os quadros ficam em `boards.ts` e as rotas do
 * resto, em `handlers.ts`.
 */
import type { DevBug, DevIdea, DevJob, DevSkill, SkillArea, SkillStatus } from '@ritmo/shared';
import { format, subDays } from 'date-fns';

export interface DevSpaceDb {
  devSkills: DevSkill[];
  devBugs: DevBug[];
  devIdeas: DevIdea[];
  devJobs: DevJob[];
}

export function createDevSpaceData(now: Date): DevSpaceDb {
  const instant = (daysAgo: number) => subDays(now, daysAgo).toISOString();
  const day = (daysAgo: number) => format(subDays(now, daysAgo), 'yyyy-MM-dd');

  const skill = (
    catalogKey: string | null,
    area: SkillArea,
    name: string,
    status: SkillStatus = 'known',
  ): DevSkill => ({
    id: `skill-${catalogKey ?? name.toLowerCase()}`,
    catalogKey,
    area,
    name,
    status,
    knownAt: status === 'known' ? instant(20) : null,
    createdAt: instant(40),
  });

  const bug = (
    id: string,
    daysAgo: number,
    fields: Pick<DevBug, 'title' | 'problem'> & Partial<DevBug>,
  ): DevBug => ({
    id,
    cause: '',
    solution: '',
    code: '',
    language: '',
    tags: [],
    projectId: null,
    solvedOn: null,
    createdAt: instant(daysAgo),
    updatedAt: instant(daysAgo),
    ...fields,
  });

  const job = (
    id: string,
    daysAgo: number,
    fields: Pick<DevJob, 'company' | 'role' | 'status'> & Partial<DevJob>,
  ): DevJob => ({
    id,
    link: null,
    appliedOn: null,
    notes: '',
    createdAt: instant(daysAgo),
    updatedAt: instant(daysAgo),
    ...fields,
  });

  return {
    devSkills: [
      skill('java', 'backend', 'Java'),
      skill('java-oop', 'backend', 'Orientação a objetos'),
      skill('java-colecoes', 'backend', 'Coleções'),
      skill('java-streams', 'backend', 'Streams e lambdas', 'studying'),
      skill('spring-boot', 'backend', 'Spring Boot', 'studying'),
      skill('sql', 'backend', 'SQL'),
      skill('html', 'frontend', 'HTML semântico'),
      skill('css', 'frontend', 'CSS'),
      skill('javascript', 'frontend', 'JavaScript'),
      skill('react', 'frontend', 'React', 'studying'),
      skill('s3', 'aws', 'S3', 'studying'),
      skill('git', 'tools', 'Git'),
      skill('docker', 'tools', 'Docker', 'studying'),
      skill(null, 'tools', 'Figma', 'studying'),
    ],
    devBugs: [
      bug('bug-1', 2, {
        title: 'Front tomava erro de CORS ao chamar a API',
        problem:
          'O navegador bloqueava a chamada com "No Access-Control-Allow-Origin header is present".',
        cause: 'O front chamava a porta 8080 direto, então era outra origem.',
        solution: 'Usar o proxy do Vite: o front chama /api e o Vite repassa para a API.',
        code: "server: {\n  proxy: {\n    '/api': 'http://localhost:8080',\n  },\n},",
        language: 'TypeScript',
        tags: ['cors', 'vite'],
        projectId: 'proj-portfolio',
        solvedOn: day(2),
      }),
      bug('bug-2', 9, {
        title: 'LazyInitializationException ao listar tarefas',
        problem: 'A lista quebrava ao montar o JSON de uma relação que não tinha sido carregada.',
        cause: 'A sessão do banco já estava fechada quando o Jackson tentou ler a relação.',
        solution: 'Buscar a relação na consulta com join fetch e devolver um DTO.',
        code: '@Query("select t from Task t left join fetch t.tags where t.ownerId = :owner")\nList<Task> findAllWithTags(UUID owner);',
        language: 'Java',
        tags: ['spring', 'jpa'],
        solvedOn: day(8),
      }),
      bug('bug-3', 1, {
        title: 'Container sobe e cai em seguida',
        problem: 'O docker compose mostra o serviço reiniciando sem parar.',
        tags: ['docker'],
      }),
    ],
    devIdeas: [
      {
        id: 'idea-1',
        title: 'Vocabulário a partir de legendas',
        description: 'Enviar a legenda de um episódio e receber as palavras novas para revisar.',
        stack: ['Java', 'Spring Boot', 'React'],
        projectId: null,
        createdAt: instant(5),
      },
      {
        id: 'idea-2',
        title: 'Portfólio full stack',
        description: 'API, interface e deploy de ponta a ponta.',
        stack: ['React', 'PostgreSQL', 'Docker'],
        projectId: 'proj-portfolio',
        createdAt: instant(40),
      },
    ],
    devJobs: [
      job('job-1', 3, {
        company: 'Nuvem Clara',
        role: 'Desenvolvimento Java júnior',
        status: 'wishlist',
        link: 'https://example.com/vagas/java-junior',
      }),
      job('job-2', 10, {
        company: 'Orbe Sistemas',
        role: 'Estágio em desenvolvimento web',
        status: 'applied',
        appliedOn: day(9),
        link: 'https://example.com/vagas/estagio-web',
        notes: 'Enviei o currículo com o link do portfólio.',
      }),
      job('job-3', 18, {
        company: 'Maré Digital',
        role: 'Front-end júnior',
        status: 'interview',
        appliedOn: day(16),
        notes: 'Revisar hooks e acessibilidade antes da conversa.',
      }),
    ],
  };
}
