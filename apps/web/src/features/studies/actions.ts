import type { StudySession, StudyTopic, StudyTrack } from '@ritmo/shared';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/http';
import type { SessionDraft } from './session-dialog';
import type { TimerTarget } from './timer';

/** O que as visões pedem à página: os diálogos e o cronômetro ficam num lugar só. */
export interface StudyActions {
  register: (draft?: SessionDraft) => void;
  editSession: (session: StudySession) => void;
  /** `null` cria uma trilha. */
  editTrack: (track: StudyTrack | null) => void;
  editTopic: (topic: StudyTopic) => void;
  startTimer: (target?: TimerTarget) => void;
  finishTimer: () => void;
}

export const showError = (error: unknown) => toast.error(errorMessage(error));
