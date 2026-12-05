import { useId, type ReactNode } from 'react';
import type { Language } from '../data/content';
import { ui } from '../data/ui';

export function KddPopover({ children, className, language }: {
  children: ReactNode;
  className: string;
  language: Language;
}) {
  const id = useId();

  return <>
    <button type="button" className={`kdd-trigger ${className}`} popoverTarget={id} aria-describedby={id}>
      {children}
    </button>
    <span id={id} className="kdd-popover" popover="auto">{ui[language].kddDescription}</span>
  </>;
}
