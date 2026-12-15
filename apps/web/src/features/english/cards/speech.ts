/**
 * Pronúncia pelo `speechSynthesis` do navegador (nada de áudio sai do aparelho). Tudo confere o
 * suporte antes: sem ele, as funções não fazem nada e não dão erro.
 */
import { useSyncExternalStore } from 'react';

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/** O suporte não muda durante a visita; o `useSyncExternalStore` evita divergência na renderização. */
export function useSpeechSupport(): boolean {
  return useSyncExternalStore(
    () => () => {},
    isSpeechSupported,
    () => false,
  );
}

/** A voz em inglês que o aparelho tiver, preferindo a americana e a que roda no próprio aparelho. */
export function pickEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en'));
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase().replace('_', '-') === 'en-us' ? 2 : 0) + (v.localService ? 1 : 0);
  return [...english].sort((a, b) => score(b) - score(a))[0] ?? null;
}

export const SPEECH_RATES = { normal: 0.95, slow: 0.6 } as const;
export type SpeechSpeed = keyof typeof SPEECH_RATES;

/** Fala `text` em inglês, interrompendo o que estiver tocando. Devolve se começou a falar. */
export function speak(text: string, speed: SpeechSpeed = 'normal', onEnd?: () => void): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = SPEECH_RATES[speed];
    const voice = pickEnglishVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* sem áudio disponível: nada a parar */
  }
}
