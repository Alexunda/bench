import { describe, expect, it } from 'vitest';

import { loadDictionary } from '../i18n/locale.js';
import { LOCALES } from '../i18n/types.js';
import {
  capLabel,
  isTypingTarget,
  matchShortcut,
  SHORTCUT_GROUPS,
  SHORTCUTS,
} from './shortcuts.js';

function press(
  key: string,
  options: { meta?: boolean; ctrl?: boolean; alt?: boolean; target?: Partial<HTMLElement> } = {},
) {
  return {
    key,
    metaKey: options.meta ?? false,
    ctrlKey: options.ctrl ?? false,
    altKey: options.alt ?? false,
    target: (options.target ?? { tagName: 'BODY' }) as EventTarget,
  };
}

const field = { tagName: 'INPUT', type: 'text' } as Partial<HTMLInputElement>;
const button = { tagName: 'BUTTON', getAttribute: () => null } as Partial<HTMLElement>;

describe('matchShortcut', () => {
  it('finds a letter in either case', () => {
    expect(matchShortcut(press('t'))?.id).toBe('theme');
    expect(matchShortcut(press('T'))?.id).toBe('theme');
  });

  it('takes ? and / as typed, whatever the layout needs to type them', () => {
    expect(matchShortcut(press('?'))?.id).toBe('help');
    expect(matchShortcut(press('/'))?.id).toBe('search.slash');
  });

  it('reads the search modifier as ⌘ on a Mac and Ctrl elsewhere', () => {
    expect(matchShortcut(press('k', { meta: true }), true)?.id).toBe('search');
    expect(matchShortcut(press('k', { ctrl: true }), true)).toBeUndefined();
    expect(matchShortcut(press('k', { ctrl: true }), false)?.id).toBe('search');
  });

  it('leaves ⌘ and Ctrl combinations to the browser', () => {
    expect(matchShortcut(press('t', { meta: true }), true)).toBeUndefined();
    expect(matchShortcut(press('n', { ctrl: true }), false)).toBeUndefined();
  });

  it('still hears a key typed with Option or AltGr, as a Danish keyboard needs', () => {
    expect(matchShortcut(press('/', { alt: true }), true)?.id).toBe('search.slash');
    // AltGr arrives as Ctrl+Alt on Windows.
    expect(matchShortcut(press('?', { ctrl: true, alt: true }), false)?.id).toBe('help');
  });

  it('ignores single keys while typing, but not search or Escape', () => {
    expect(matchShortcut(press('t', { target: field }))).toBeUndefined();
    expect(matchShortcut(press('k', { meta: true, target: field }), true)?.id).toBe('search');
    expect(matchShortcut(press('Escape', { target: field }))?.id).toBe('close');
  });

  it('lets Space press a focused button rather than run a simulator', () => {
    expect(matchShortcut(press(' '))?.id).toBe('sim.run');
    expect(matchShortcut(press(' ', { target: button }))).toBeUndefined();
  });

  it('matches nothing for a key with no shortcut', () => {
    expect(matchShortcut(press('q'))).toBeUndefined();
  });
});

describe('isTypingTarget', () => {
  it('knows a text field from a checkbox', () => {
    expect(isTypingTarget(field as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'INPUT', type: 'checkbox' } as unknown as EventTarget)).toBe(
      false,
    );
    expect(isTypingTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(
      isTypingTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget),
    ).toBe(true);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('the shortcut table', () => {
  it('gives no two shortcuts the same key', () => {
    const keys = SHORTCUTS.map((shortcut) => `${shortcut.mod ? 'mod+' : ''}${shortcut.key}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('puts every shortcut in a group the overlay prints', () => {
    for (const shortcut of SHORTCUTS) expect(SHORTCUT_GROUPS).toContain(shortcut.group);
  });

  it.each(LOCALES)('describes every shortcut and group in %s', async (locale) => {
    const dictionary = await loadDictionary(locale);
    for (const shortcut of SHORTCUTS) expect(dictionary[`ui.keys.${shortcut.id}`]).toBeTruthy();
    for (const group of SHORTCUT_GROUPS) expect(dictionary[`ui.keys.group.${group}`]).toBeTruthy();
  });

  it('prints the modifier the machine has', () => {
    expect(capLabel('mod', true)).toBe('⌘');
    expect(capLabel('mod', false)).toBe('Ctrl');
    expect(capLabel('K', true)).toBe('K');
  });
});
