import { useEffect, useRef } from 'react';

/**
 * Every keyboard shortcut in Bench, in one table.
 *
 * The table is what the `?` overlay prints and what the key handler matches, so the overlay can
 * never document a key that does nothing or miss one that does. What a shortcut *does* belongs to
 * whoever owns the action — the app shell owns search and theme, a simulator's transport owns
 * run and step — and is registered with `useShortcut` while that owner is on screen.
 */

export type ShortcutId =
  | 'help'
  | 'search'
  | 'search.slash'
  | 'tool.previous'
  | 'tool.next'
  | 'theme'
  | 'language'
  | 'steps'
  | 'close'
  | 'sim.run'
  | 'sim.step';

export type ShortcutGroup = 'app' | 'tool' | 'sim';

export interface Shortcut {
  readonly id: ShortcutId;
  readonly group: ShortcutGroup;
  /** `event.key`, compared case-insensitively for letters. */
  readonly key: string;
  /** ⌘ on a Mac, Ctrl elsewhere. Such a shortcut also works while typing in a field. */
  readonly mod?: boolean;
  /** Works while typing in a field. */
  readonly whileTyping?: boolean;
  /** What the overlay prints, as key caps. `mod` is shown as ⌘ or Ctrl to match the machine. */
  readonly caps: readonly string[];
}

export const SHORTCUTS: readonly Shortcut[] = [
  { id: 'help', group: 'app', key: '?', caps: ['?'] },
  { id: 'search', group: 'app', key: 'k', mod: true, whileTyping: true, caps: ['mod', 'K'] },
  { id: 'search.slash', group: 'app', key: '/', caps: ['/'] },
  { id: 'close', group: 'app', key: 'Escape', whileTyping: true, caps: ['Esc'] },
  // Letters rather than [ and ]: those need Option or AltGr on a Danish keyboard.
  { id: 'tool.previous', group: 'tool', key: 'p', caps: ['P'] },
  { id: 'tool.next', group: 'tool', key: 'n', caps: ['N'] },
  { id: 'steps', group: 'tool', key: 's', caps: ['S'] },
  { id: 'theme', group: 'app', key: 't', caps: ['T'] },
  { id: 'language', group: 'app', key: 'l', caps: ['L'] },
  { id: 'sim.run', group: 'sim', key: ' ', caps: ['Space'] },
  { id: 'sim.step', group: 'sim', key: '.', caps: ['.'] },
];

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = ['app', 'tool', 'sim'];

/** True on Apple platforms, where the modifier is ⌘ rather than Ctrl. */
export function isApple(platform: string = navigator.userAgent): boolean {
  return /Mac|iPhone|iPad|iPod/.test(platform);
}

export function capLabel(cap: string, apple = isApple()): string {
  return cap === 'mod' ? (apple ? '⌘' : 'Ctrl') : cap;
}

interface TargetLike {
  readonly tagName?: string;
  readonly isContentEditable?: boolean;
  readonly getAttribute?: (name: string) => string | null;
  readonly type?: string;
}

const TEXT_INPUTS = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** A field that takes typed characters: a letter typed there is text, never a command. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as TargetLike | null;
  if (!element?.tagName) return false;
  if (element.isContentEditable) return true;
  const tag = element.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') return TEXT_INPUTS.has((element.type ?? 'text').toLowerCase());
  return false;
}

/** A control Space already presses: a button, a link, a checkbox, a slider. */
function spaceActivates(target: EventTarget | null): boolean {
  const element = target as TargetLike | null;
  if (!element?.tagName) return false;
  const tag = element.tagName.toLowerCase();
  if (['button', 'a', 'summary', 'input'].includes(tag)) return true;
  const role = element.getAttribute?.('role');
  return role === 'button' || role === 'slider' || role === 'switch' || role === 'checkbox';
}

/** The shortcut a key press means here, if any. */
export function matchShortcut(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'target'>,
  apple = isApple(),
): Shortcut | undefined {
  // Ctrl+Alt is AltGr on Windows — a way of typing a character, not a command modifier.
  const mod = apple ? event.metaKey : event.ctrlKey && !event.altKey;
  const typing = isTypingTarget(event.target);
  // Letters fold case, so Shift or Caps Lock does not matter. `?` and `/` arrive as themselves
  // whatever a keyboard layout has to do to type them.
  const pressed = event.key.length === 1 ? event.key.toLowerCase() : event.key;

  return SHORTCUTS.find((shortcut) => {
    if (shortcut.key !== pressed) return false;
    if (Boolean(shortcut.mod) !== mod) return false;
    // A plain-key shortcut never fires with ⌘ or Ctrl held: ⌘C is still copy. Option and AltGr
    // (Ctrl+Alt on Windows) are allowed, because a Danish keyboard needs them to type some keys.
    if (!shortcut.mod && (event.metaKey || (event.ctrlKey && !event.altKey))) return false;
    if (typing && !shortcut.whileTyping) return false;
    if (shortcut.key === ' ' && spaceActivates(event.target)) return false;
    return true;
  });
}

// --- who handles what --------------------------------------------------------------------------

type Handler = () => void;
const handlers = new Map<ShortcutId, Handler[]>();

/** The handler for a shortcut, if anything on screen has claimed it. The latest claim wins. */
export function handlerFor(id: ShortcutId): Handler | undefined {
  const stack = handlers.get(id);
  return stack?.[stack.length - 1];
}

/**
 * Claims a shortcut while the component is mounted and `enabled` holds. The latest handler is
 * always the one called, so it may close over fresh state without re-registering.
 */
export function useShortcut(id: ShortcutId, handler: Handler, enabled = true): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    const call: Handler = () => latest.current();
    const stack = handlers.get(id) ?? [];
    stack.push(call);
    handlers.set(id, stack);
    return () => {
      const current = handlers.get(id) ?? [];
      handlers.set(
        id,
        current.filter((candidate) => candidate !== call),
      );
    };
  }, [id, enabled]);
}

/** Whether something on screen handles a shortcut — the overlay greys out the rest. */
export function isClaimed(id: ShortcutId): boolean {
  return handlerFor(id) !== undefined;
}

/** The one key listener. Mounted once, by the app. */
export function useShortcutListener(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const shortcut = matchShortcut(event);
      if (!shortcut) return;
      const handler = handlerFor(shortcut.id);
      if (!handler) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
