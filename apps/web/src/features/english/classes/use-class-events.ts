import type { EnglishSettings } from '@ritmo/shared';
import { useMemo } from 'react';
import { useAgenda } from '@/features/agenda/api';
import { useGoogleStatus } from '@/features/agenda/google-api';
import { DEMO_MODE } from '@/lib/env';
import { agendaRange, classEvents } from '../logic';

/**
 * As aulas vêm da Agenda (a API só lê o Google Calendar): eventos do Google dos últimos e dos
 * próximos 30 dias cujo título tem alguma das palavras das configurações.
 */
export function useClassEvents(today: string, settings: EnglishSettings | undefined) {
  const { from, to } = agendaRange(today);
  const agenda = useAgenda(from, to);
  // O modo demonstração não tem Google de verdade: as aulas de exemplo já vêm na agenda.
  const google = useGoogleStatus(!DEMO_MODE);
  const keywords = settings?.classKeywords;
  const events = useMemo(
    () => (agenda.data && keywords ? classEvents(agenda.data, keywords) : []),
    [agenda.data, keywords],
  );
  return {
    agenda,
    events,
    /** `false` só quando o servidor disse que a conta Google ainda não foi conectada. */
    googleConnected: DEMO_MODE || google.data?.connected !== false,
  };
}
