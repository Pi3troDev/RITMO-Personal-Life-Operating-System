import { z } from 'zod';

/** Só aceitamos navegar para o próprio GitHub. */
const githubUrlSchema = z.string().url().startsWith('https://github.com/');

/** Situação da conexão com o GitHub (somente leitura). */
export const githubStatusSchema = z.object({
  /** O servidor tem um GitHub App configurado. */
  configured: z.boolean(),
  connected: z.boolean(),
  login: z.string().nullable(),
  /** Onde o usuário escolhe os repositórios que o app pode ler. */
  installUrl: githubUrlSchema.nullable(),
});
export type GitHubStatus = z.infer<typeof githubStatusSchema>;

export const githubAuthorizeSchema = z.object({ url: githubUrlSchema });

const githubItemSchema = z.object({
  number: z.number(),
  title: z.string().nullable(),
  author: z.string().nullable(),
  url: githubUrlSchema.nullable(),
  createdAt: z.string().nullable(),
  draft: z.boolean(),
});
export type GitHubItem = z.infer<typeof githubItemSchema>;

/** Atividade do repositório de um projeto. Lista nula = aquela parte não pôde ser lida. */
export const githubActivitySchema = z.object({
  state: z.enum(['ok', 'not_configured', 'not_connected', 'no_repository', 'no_access', 'unavailable']),
  installUrl: githubUrlSchema.nullable(),
  repository: z
    .object({
      fullName: z.string(),
      url: githubUrlSchema.nullable(),
      privateRepo: z.boolean(),
      defaultBranch: z.string().nullable(),
    })
    .nullable(),
  commits: z
    .array(
      z.object({
        sha: z.string(),
        message: z.string().nullable(),
        author: z.string().nullable(),
        date: z.string().nullable(),
        url: githubUrlSchema.nullable(),
      }),
    )
    .nullable(),
  pullRequests: z.array(githubItemSchema).nullable(),
  issues: z.array(githubItemSchema).nullable(),
  runs: z
    .array(
      z.object({
        name: z.string().nullable(),
        branch: z.string().nullable(),
        status: z.string().nullable(),
        conclusion: z.string().nullable(),
        url: githubUrlSchema.nullable(),
        createdAt: z.string().nullable(),
      }),
    )
    .nullable(),
});
export type GitHubActivity = z.infer<typeof githubActivitySchema>;
