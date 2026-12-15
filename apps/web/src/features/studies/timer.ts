/**
 * O cronômetro de foco vive só no navegador. Guardamos o INSTANTE em que ele começou (e o que já
 * tinha acumulado), não um contador: assim ele sobrevive a recarregar a página, a trocar de aba e
 * ao celular apagando a tela. No localStorage ficam apenas números e ids, nenhum texto da pessoa.
 */
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { useNow } from '@/lib/use-now';

export const TIMER_KEY = 'ritmo:study-timer';

const timerSchema = z.object({
  /** Quando voltou a correr; `null` = pausado. */
  startedAt: z.number().nullable(),
  accumulatedMs: z.number().nonnegative(),
  trackId: z.string().nullable(),
  topicId: z.string().nullable(),
});
export type StudyTimer = z.infer<typeof timerSchema>;

export interface TimerTarget {
  trackId?: string | null;
  topicId?: string | null;
}

export function elapsedMs(timer: StudyTimer, now: number) {
  return timer.accumulatedMs + (timer.startedAt ? Math.max(0, now - timer.startedAt) : 0);
}

/** Minutos da sessão: arredonda, com pelo menos 1 e no máximo um dia. */
export function elapsedMinutes(ms: number) {
  return Math.min(24 * 60, Math.max(1, Math.round(ms / 60_000)));
}

/** "05:07" ou "1:05:07". */
export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const two = (n: number) => String(n).padStart(2, '0');
  const rest = `${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

const listeners = new Set<() => void>();
// Sem localStorage (navegação privada, cota cheia) o cronômetro vale até a página fechar.
let memory: string | null = null;
// O mesmo texto devolve o mesmo objeto, como o useSyncExternalStore exige.
let cache: { raw: string | null; value: StudyTimer | null } = { raw: null, value: null };

function readRaw() {
  try {
    return localStorage.getItem(TIMER_KEY);
  } catch {
    return memory;
  }
}

function parse(raw: string | null): StudyTimer | null {
  if (!raw) return null;
  try {
    const result = timerSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function readTimer() {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, value: parse(raw) };
  return cache.value;
}

function write(timer: StudyTimer | null) {
  memory = timer && JSON.stringify(timer);
  try {
    if (memory) localStorage.setItem(TIMER_KEY, memory);
    else localStorage.removeItem(TIMER_KEY);
  } catch {
    /* fica só na memória */
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Outra aba mexeu no cronômetro.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function startTimer({ trackId = null, topicId = null }: TimerTarget = {}) {
  write({ startedAt: Date.now(), accumulatedMs: 0, trackId, topicId });
}

export function pauseTimer() {
  const timer = readTimer();
  if (!timer?.startedAt) return;
  write({ ...timer, startedAt: null, accumulatedMs: elapsedMs(timer, Date.now()) });
}

export function resumeTimer() {
  const timer = readTimer();
  if (!timer || timer.startedAt) return;
  write({ ...timer, startedAt: Date.now() });
}

export function clearTimer() {
  write(null);
}

export function useStudyTimer() {
  return useSyncExternalStore(subscribe, readTimer);
}

/** O tempo corrido, atualizado a cada segundo enquanto a tela está aberta. */
export function useElapsed(timer: StudyTimer) {
  const now = useNow(1000);
  return elapsedMs(timer, now.getTime());
}
