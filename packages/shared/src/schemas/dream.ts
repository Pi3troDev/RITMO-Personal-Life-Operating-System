import { z } from 'zod';
import { dateSchema, dateTimeSchema, idSchema } from './common';

/** Mural dos Sonhos ("Visão 2027"). Os limites são os mesmos da API. */
export const DREAM_LIMITS = {
  title: 120,
  why: 2000,
  /** Quantos sonhos cabem no mural. */
  count: 30,
  /** Tamanho máximo da foto enviada (8 MB). */
  imageBytes: 8 * 1024 * 1024,
} as const;

/** A API confere o conteúdo do arquivo; estes são os únicos formatos aceitos. */
export const DREAM_IMAGE_TYPES = ['image/jpeg', 'image/png'] as const;

export const dreamSchema = z.object({
  id: idSchema,
  title: z.string(),
  why: z.string(),
  targetDate: dateSchema.nullable(),
  goalId: idSchema.nullable(),
  manualProgress: z.number().int().min(0).max(100),
  /** 100 se realizado; senão o do objetivo ligado; sem objetivo, o manual. */
  progress: z.number().min(0).max(100),
  achievedAt: dateTimeSchema.nullable(),
  hasImage: z.boolean(),
  /** Muda a cada troca de foto; é usada só como chave de cache. */
  imageVersion: z.union([z.string(), z.number()]).nullable(),
  createdAt: dateTimeSchema,
});
export type Dream = z.infer<typeof dreamSchema>;

/** O sonho inteiro: serve para criar e para editar (o PUT substitui todos os campos). */
export const dreamInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Dê um nome ao seu sonho.')
    .max(DREAM_LIMITS.title, 'Use até 120 caracteres no nome.'),
  why: z.string().trim().max(DREAM_LIMITS.why, 'Use até 2000 caracteres.').default(''),
  targetDate: dateSchema.nullable().optional(),
  goalId: idSchema.nullable().optional(),
  manualProgress: z.number().int().min(0).max(100).default(0),
  achieved: z.boolean().default(false),
});
export type DreamInput = z.infer<typeof dreamInputSchema>;
