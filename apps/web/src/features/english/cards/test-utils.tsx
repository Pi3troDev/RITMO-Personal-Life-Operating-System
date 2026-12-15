import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';

export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

/** Um `speechSynthesis` de mentira que guarda o que foi falado. */
export function stubSpeech() {
  const spoken: { text: string; rate: number; lang: string }[] = [];
  class Utterance {
    voice: unknown = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    rate = 1;
    lang = '';
    constructor(public text: string) {}
  }
  const synth = {
    speak: vi.fn((u: Utterance) => spoken.push({ text: u.text, rate: u.rate, lang: u.lang })),
    cancel: vi.fn(),
    getVoices: () => [],
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  return { spoken, synth };
}
