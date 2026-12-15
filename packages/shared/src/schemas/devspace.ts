/**
 * Dev Space: habilidades, diário de bugs, ideias de projetos e vagas. Contrato de `/api/v1/dev`;
 * o PUT substitui todos os campos editáveis. Os quadros ficam em `board.ts`.
 */
import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

export const DEV_LIMITS = { skills: 300, bugs: 500, ideas: 200, jobs: 300 } as const;

/** Lista de textos curtos (etiquetas e tecnologias). */
const shortList = (max: number, message: string) =>
  z.array(z.string().trim().min(1).max(30, 'Cada item pode ter até 30 caracteres.')).max(max, message);

const noRepeats = (values: string[]) => new Set(values).size === values.length;

// ---- Habilidades ------------------------------------------------------------------------------

export const SKILL_AREAS = ['backend', 'frontend', 'aws', 'tools'] as const;
export const skillAreaSchema = z.enum(SKILL_AREAS);
export type SkillArea = z.infer<typeof skillAreaSchema>;

export const SKILL_AREA_LABELS: Record<SkillArea, string> = {
  backend: 'Backend',
  frontend: 'Frontend',
  aws: 'AWS',
  tools: 'Ferramentas',
};

export const SKILL_STATUSES = ['not_started', 'studying', 'known'] as const;
export const skillStatusSchema = z.enum(SKILL_STATUSES);
export type SkillStatus = z.infer<typeof skillStatusSchema>;

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  not_started: 'Não comecei',
  studying: 'Estudando',
  known: 'Já sei',
};

/** Só o que a pessoa marcou ou criou; o catálogo fixo fica no front. */
export const devSkillSchema = z.object({
  id: idSchema,
  /** Nulo nas habilidades criadas pela própria pessoa. */
  catalogKey: z.string().nullable(),
  area: skillAreaSchema,
  name: z.string(),
  status: skillStatusSchema,
  /** Preenchido pelo servidor ao virar `known`. */
  knownAt: dateTimeSchema.nullable(),
  createdAt: dateTimeSchema,
});
export type DevSkill = z.infer<typeof devSkillSchema>;

export const devSkillInputSchema = z.object({
  catalogKey: z
    .string()
    .max(60)
    .regex(/^[a-z0-9-]+$/)
    .nullish(),
  area: skillAreaSchema,
  name: z
    .string()
    .trim()
    .min(1, 'Dê um nome à habilidade.')
    .max(80, 'Use até 80 caracteres no nome.'),
  status: skillStatusSchema,
});
export type DevSkillInput = z.infer<typeof devSkillInputSchema>;

// ---- Diário de bugs ---------------------------------------------------------------------------

export const devBugSchema = z.object({
  id: idSchema,
  title: z.string(),
  problem: z.string(),
  cause: z.string(),
  solution: z.string(),
  code: z.string(),
  language: z.string(),
  tags: z.array(z.string()),
  projectId: idSchema.nullable(),
  solvedOn: dateSchema.nullable(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
export type DevBug = z.infer<typeof devBugSchema>;

export const devBugInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Dê um título ao bug.')
    .max(160, 'Use até 160 caracteres no título.'),
  problem: z
    .string()
    .trim()
    .min(1, 'Conte qual foi o problema.')
    .max(4000, 'O problema passa de 4000 caracteres.'),
  cause: z.string().max(4000, 'A causa passa de 4000 caracteres.').default(''),
  solution: z.string().max(4000, 'A solução passa de 4000 caracteres.').default(''),
  /** Sem `trim`: os espaços do começo fazem parte do código. */
  code: z.string().max(8000, 'O código passa de 8000 caracteres.').default(''),
  language: z.string().trim().max(30, 'Use até 30 caracteres na linguagem.').default(''),
  tags: shortList(8, 'Use até 8 etiquetas.')
    .refine(noRepeats, 'Há etiquetas repetidas.')
    .default([]),
  projectId: idSchema.nullish(),
  solvedOn: dateSchema.nullish(),
});
export type DevBugInput = z.infer<typeof devBugInputSchema>;

// ---- Ideias de projetos -----------------------------------------------------------------------

export const devIdeaSchema = z.object({
  id: idSchema,
  title: z.string(),
  description: z.string(),
  stack: z.array(z.string()),
  /** Preenchido quando a ideia vira projeto. */
  projectId: idSchema.nullable(),
  createdAt: dateTimeSchema,
});
export type DevIdea = z.infer<typeof devIdeaSchema>;

export const devIdeaInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Dê um nome à ideia.')
    .max(120, 'Use até 120 caracteres no nome.'),
  description: z.string().max(2000, 'A descrição passa de 2000 caracteres.').default(''),
  stack: shortList(10, 'Use até 10 tecnologias.').default([]),
  projectId: idSchema.nullish(),
});
export type DevIdeaInput = z.infer<typeof devIdeaInputSchema>;

// ---- Vagas ------------------------------------------------------------------------------------

export const JOB_STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'] as const;
export const jobStatusSchema = z.enum(JOB_STATUSES);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  wishlist: 'Quero me candidatar',
  applied: 'Candidatura enviada',
  interview: 'Entrevista',
  offer: 'Proposta',
  rejected: 'Não foi desta vez',
};

export const devJobSchema = z.object({
  id: idSchema,
  company: z.string(),
  role: z.string(),
  link: z.string().nullable(),
  status: jobStatusSchema,
  appliedOn: dateSchema.nullable(),
  notes: z.string(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
export type DevJob = z.infer<typeof devJobSchema>;

export const devJobInputSchema = z.object({
  company: z
    .string()
    .trim()
    .min(1, 'Informe a empresa.')
    .max(120, 'Use até 120 caracteres na empresa.'),
  role: z.string().trim().min(1, 'Informe o cargo.').max(120, 'Use até 120 caracteres no cargo.'),
  link: z
    .url({ protocol: /^https?$/, error: 'O link precisa começar com http:// ou https://' })
    .max(500, 'O link passa de 500 caracteres.')
    .nullish(),
  status: jobStatusSchema,
  appliedOn: dateSchema.nullish(),
  notes: z.string().max(4000, 'As anotações passam de 4000 caracteres.').default(''),
});
export type DevJobInput = z.infer<typeof devJobInputSchema>;

// ---- Portfólio público ------------------------------------------------------------------------
export const portfolioSettingsSchema = z.object({
  slug: z.string(),
  enabled: z.boolean(),
  displayName: z.string(),
  headline: z.string(),
  bio: z.string(),
  githubUrl: z.string(),
  linkedinUrl: z.string(),
  showSkills: z.boolean(),
  projectIds: z.array(z.string()),
});
export type PortfolioSettings = z.infer<typeof portfolioSettingsSchema>;

export const publicPortfolioSchema = z.object({
  displayName: z.string(),
  headline: z.string(),
  bio: z.string(),
  githubUrl: z.string(),
  linkedinUrl: z.string(),
  skills: z.array(z.object({ area: z.string(), name: z.string() })),
  projects: z.array(
    z.object({
      name: z.string(),
      description: z.string().nullable(),
      siteUrl: z.string().nullable(),
      repositoryUrl: z.string().nullable(),
    }),
  ),
});
export type PublicPortfolio = z.infer<typeof publicPortfolioSchema>;
