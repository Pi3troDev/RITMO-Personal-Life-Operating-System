import { apiErrorSchema } from '@ritmo/shared';
import type { z } from 'zod';
import { ApiError } from './api-error';
import { DEMO_MODE } from './env';
import { matchSpringRoute } from './spring-gateway';

export { ApiError };

export const API_BASE = '/api/v1';

type QueryValue = string | number | boolean | null | undefined;

interface RequestOptions<S extends z.ZodType | undefined> {
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** When given, the response body is validated and typed by this schema. */
  schema?: S;
  signal?: AbortSignal;
}

/** Opções de uma chamada "crua" (sem schema). `token` troca o token de acesso só nesta chamada. */
export interface RawOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  token?: string;
  cache?: RequestCache;
}

type Result<S> = S extends z.ZodType ? z.infer<S> : void;

// The access token lives only in memory; the refresh token is an httpOnly cookie.
let accessToken: string | null = null;
let onSessionExpired: (() => void) | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const url = new URL(API_BASE + path, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  return url;
}

const UNEXPECTED = 'Não foi possível concluir a operação. Tente novamente.';

/**
 * Converte a resposta de erro em ApiError. Entende o formato da API Spring (RFC 9457:
 * `{ title, detail, errors }`) e o formato do modo demonstração (`{ error: { code, message } }`).
 */
async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);

  const legacy = apiErrorSchema.safeParse(body);
  if (legacy.success) {
    const { code, message, details } = legacy.data.error;
    return new ApiError(response.status, code, message, details);
  }

  if (body && typeof body === 'object') {
    const problem = body as { detail?: unknown; title?: unknown; errors?: unknown };
    const message = typeof problem.detail === 'string' && problem.detail ? problem.detail : UNEXPECTED;
    return new ApiError(response.status, `HTTP_${response.status}`, message, problem.errors);
  }
  return new ApiError(response.status, 'UNEXPECTED', UNEXPECTED);
}

function serialize(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  return body instanceof FormData ? body : JSON.stringify(body);
}

async function send(method: string, path: string, options: RawOptions) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  // Arquivo (FormData): o navegador define o Content-Type sozinho, com o separador do multipart.
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const token = options.token ?? accessToken;
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      headers,
      credentials: 'include',
      body: serialize(options.body),
      signal: options.signal,
      cache: options.cache,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError(0, 'NETWORK', 'Sem conexão com o servidor. Verifique sua internet.');
  }
}

/** Exchanges the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      const response = await send('POST', '/auth/refresh', {});
      if (!response.ok) return false;
      const data = (await response.json()) as { accessToken?: string };
      if (!data.accessToken) return false;
      accessToken = data.accessToken;
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Faz a chamada e renova a sessão se o token expirou. Erros viram `ApiError`. */
async function authorized(method: string, path: string, options: RawOptions): Promise<Response> {
  let response = await send(method, path, options);

  if (response.status === 401 && !path.startsWith('/auth/') && !options.token) {
    if (await refreshSession()) {
      response = await send(method, path, options);
    } else {
      accessToken = null;
      onSessionExpired?.();
    }
  }

  if (!response.ok) throw await toApiError(response);
  return response;
}

/** Como {@link authorized}, devolvendo o JSON (ou `undefined` no 204). */
export async function rawRequest(method: string, path: string, options: RawOptions = {}): Promise<unknown> {
  const response = await authorized(method, path, options);
  if (response.status === 204) return undefined;
  return response.json();
}

async function request<S extends z.ZodType | undefined = undefined>(
  method: string,
  path: string,
  options: RequestOptions<S> = {},
): Promise<Result<S>> {
  // Fora do modo demonstração, algumas rotas do front são traduzidas para a API Spring
  // (ver spring-gateway.ts). As demais seguem direto, como sempre.
  const route = DEMO_MODE ? null : matchSpringRoute(method, path);
  const data = route
    ? await route.handler({ call: rawRequest, query: options.query, body: options.body }, route.params)
    : await rawRequest(method, path, options);

  if (!options.schema || data === undefined) return undefined as Result<S>;
  return options.schema.parse(data) as Result<S>;
}

type BodyOptions<S extends z.ZodType | undefined> = Omit<RequestOptions<S>, 'body'>;

export const api = {
  get: <S extends z.ZodType | undefined = undefined>(path: string, options?: BodyOptions<S>) =>
    request<S>('GET', path, options),
  post: <S extends z.ZodType | undefined = undefined>(
    path: string,
    body?: unknown,
    options?: BodyOptions<S>,
  ) => request<S>('POST', path, { ...options, body }),
  put: <S extends z.ZodType | undefined = undefined>(
    path: string,
    body?: unknown,
    options?: BodyOptions<S>,
  ) => request<S>('PUT', path, { ...options, body }),
  patch: <S extends z.ZodType | undefined = undefined>(
    path: string,
    body?: unknown,
    options?: BodyOptions<S>,
  ) => request<S>('PATCH', path, { ...options, body }),
  delete: (path: string, options?: BodyOptions<undefined>) => request('DELETE', path, options),
  /** Baixa um arquivo que exige login (uma tag `<img src>` não enviaria o token). */
  blob: async (path: string, options: Pick<RawOptions, 'cache'> = {}) =>
    (await authorized('GET', path, options)).blob(),
};

/** Message safe to show to the user for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Algo não saiu como esperado. Tente novamente.';
}
