import { Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { speak, useSpeechSupport, type SpeechSpeed } from './speech';

/**
 * "Ouvir": a pronúncia em inglês pelo navegador. Se o navegador não tiver voz, o botão nem aparece
 * (quem precisa do áudio, como o ditado, avisa por conta própria).
 */
export function SpeakButton({
  text,
  speed = 'normal',
  label = 'Ouvir',
  subject,
  size = 'sm',
  className,
}: {
  text: string;
  speed?: SpeechSpeed;
  label?: string;
  /** O que será lido, para quem usa leitor de tela: "Ouvir: bug". */
  subject?: string;
  size?: 'sm' | 'default';
  className?: string;
}) {
  const supported = useSpeechSupport();
  if (!supported) return null;
  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className={cn('max-lg:min-h-11', className)}
      aria-label={subject ? `${label}: ${subject}` : label}
      onClick={() => speak(text, speed)}
    >
      <Volume2 aria-hidden />
      {label}
    </Button>
  );
}
