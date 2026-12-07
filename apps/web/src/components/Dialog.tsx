import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from 'react';

import { useShortcut } from '../keyboard/shortcuts.js';

/**
 * A modal on Bench's instrument face: the search, the shortcut list and the tour.
 *
 * Focus moves in when it opens, Tab cycles inside it rather than wandering into the page
 * behind, Escape and a click outside close it, and focus goes back to whatever opened it — so
 * a keyboard user is never left at the top of the page after closing one.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Dialog({
  open,
  onClose,
  label,
  initialFocus,
  className = '',
  children,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly label: string;
  /** What gets focus on opening; the first focusable element otherwise. */
  readonly initialFocus?: RefObject<HTMLElement | null>;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useShortcut('close', onClose, open);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target = initialFocus?.current ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    (target ?? panel.current)?.focus();
    return () => opener?.focus();
  }, [open, initialFocus]);

  if (!open) return null;

  const trapTab = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Tab' || !panel.current) return;
    const focusable = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ground/80 p-4 pt-[10vh] print:hidden"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={trapTab}
        onClick={(event) => event.stopPropagation()}
        className={`flex w-full max-w-lg flex-col overflow-hidden rounded-sm border border-line bg-panel ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
