import { useEffect, useRef, type KeyboardEvent } from 'react';

interface Props {
  value: string;
  label: string;
  maxLength: number;
  onCommit: (value: string) => void;
  onCancel: () => void;
  className?: string;
}

/** Campo de texto sobre o desenho: Enter confirma, Shift+Enter quebra a linha, Esc desiste. */
export function LabelInput({ value, label, maxLength, onCommit, onCancel, className }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    // Um quadro depois: o React Flow ainda pode puxar o foco para o elemento clicado.
    const frame = requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    event.stopPropagation();
    if (event.key === 'Escape') {
      cancelled.current = true;
      onCancel();
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <textarea
      ref={ref}
      aria-label={label}
      defaultValue={value}
      maxLength={maxLength}
      rows={Math.max(1, value.split('\n').length)}
      className={`nodrag nopan nowheel board-label-input ${className ?? ''}`}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!cancelled.current) onCommit(event.target.value);
      }}
    />
  );
}
