import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './App.js';
import { ToolBoundary } from './components/ToolStates.js';
import { UpdateChip } from './components/UpdateChip.js';
import { LocaleProvider } from './i18n/LocaleProvider.js';
import { useAppUpdate } from './pwa/service-worker.js';
import { usePreferences } from './state/preferences.js';
import { renderWithLocale } from './test-support/render.js';
import { loadTool, TOOLS, ToolLoadError, toolEntryById, toolsForCourse } from './tools/registry.js';

/**
 * The app around the tools: loading, failing, not finding, the tour, the overlays and the
 * keyboard (Phase 8). The tools themselves are tested on their own.
 */

function at(hash: string) {
  window.history.replaceState(null, '', hash);
}

const key = (name: string, target: Window | Element = window) =>
  fireEvent.keyDown(target, { key: name });

// A tool's chunk is transformed on first import under Vitest, which can take a while for a
// simulator and everything behind it.
const SLOW = { timeout: 5000 };

beforeEach(() => {
  at('#/');
  useAppUpdate.setState({ status: 'none' });
});

describe('opening a tool', () => {
  it('opens the first tool in the rail on a bare #/', async () => {
    renderWithLocale(<App />);
    expect(
      await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" }),
    ).toBeTruthy();
    expect(TOOLS[0]?.id).toBe('ohms-law');
  });

  it('shows the tool’s heading, and says it is loading, while its code arrives', async () => {
    at('#/zener');
    renderWithLocale(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Zener regulator' })).toBeTruthy();
    expect(screen.getByText('Opening the tool…')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('Opening the tool…')).toBeNull(), SLOW);
  });

  it('says so when a link names no tool, instead of quietly opening another', () => {
    at('#/ohms-lov');
    renderWithLocale(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'That tool does not exist.' }),
    ).toBeTruthy();
    expect(screen.getByText('#/ohms-lov')).toBeTruthy();
    expect(screen.getByRole('link', { name: "Open Ohm's law and power" })).toBeTruthy();
  });
});

describe('the first-run tour', () => {
  it('opens once on a first visit, walks four cards and is remembered', async () => {
    renderWithLocale(<App />, 'en', { tourSeen: false });
    const dialog = screen.getByRole('dialog', { name: 'Introduction to Bench' });
    expect(within(dialog).getByRole('heading', { name: 'Welcome to Bench' })).toBeTruthy();
    expect(within(dialog).getByText('1 of 4')).toBeTruthy();

    for (let step = 0; step < 3; step += 1) fireEvent.click(within(dialog).getByText('Next'));
    expect(within(dialog).getByRole('heading', { name: 'Find your way' })).toBeTruthy();
    fireEvent.click(within(dialog).getByText('Get started'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(usePreferences.getState().tourSeen).toBe(true);
    await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" });
  });

  it('does not open for someone who has seen it, and can be taken again from the ? list', () => {
    renderWithLocale(<App />);
    expect(screen.queryByRole('dialog')).toBeNull();
    key('?');
    fireEvent.click(screen.getByText('Take the tour again'));
    expect(screen.getByRole('dialog', { name: 'Introduction to Bench' })).toBeTruthy();
  });
});

describe('keyboard', () => {
  it('lists every shortcut on ?, closes on Escape and hands focus back', () => {
    renderWithLocale(<App />);
    const opener = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByText('Next tool')).toBeTruthy();
    expect(within(dialog).getByText('Run or pause')).toBeTruthy();

    key('Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('keeps Tab inside an open dialog', () => {
    renderWithLocale(<App />);
    key('?');
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    const buttons = within(dialog).getAllByRole('button');
    const last = buttons[buttons.length - 1];
    last?.focus();
    fireEvent.keyDown(last ?? dialog, { key: 'Tab' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('searches with /, and Enter opens the highlighted tool', async () => {
    renderWithLocale(<App />);
    key('/');
    const input = screen.getByRole('combobox', { name: 'Search tools' });
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'divider' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Voltage divider' })).toBeTruthy();
  });

  it('steps through the rail with N and P, wrapping at the ends', async () => {
    at('#/ohms-law');
    renderWithLocale(<App />);
    await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" });
    key('n');
    await screen.findByRole('heading', { level: 1, name: TOOLS[1]?.title.en ?? '' });
    expect(window.location.hash).toMatch(new RegExp(`^#/${TOOLS[1]?.id ?? ''}`));
    key('p');
    // The URL changes before the page does; the next key has to see the new page.
    await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" });
    key('p');
    await waitFor(() => expect(window.location.hash).toBe(`#/${TOOLS[TOOLS.length - 1]?.id}`));
  });

  it('does not pull the address back when a tool left behind finishes loading', async () => {
    // A tool no other test here has opened, so its code is still on its way when the address
    // moves on — and arrives before the page has caught up with the new address.
    const left = toolEntryById('battery-runtime');
    if (!left) throw new Error('battery-runtime is missing from the index');
    at('#/battery-runtime');
    renderWithLocale(<App />);
    // The code arrives first; the page renders it a moment later, after the address moved on.
    await loadTool(left);
    window.location.hash = '#/zener';
    await screen.findByRole('heading', { level: 1, name: 'Zener regulator' }, SLOW);
    expect(window.location.hash).toMatch(/^#\/zener/);
  });

  it('stays inside the course filter when stepping', async () => {
    const digital = toolsForCourse('02138');
    at(`#/${digital[0]?.id}`);
    renderWithLocale(<App />, 'en', { course: '02138' });
    key('n');
    await waitFor(() => expect(window.location.hash).toBe(`#/${digital[1]?.id}`));
  });

  it('switches theme with T and language with L', async () => {
    renderWithLocale(<App />);
    await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" });
    key('t');
    expect(usePreferences.getState().theme).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    key('l');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ohms lov og effekt' }),
    ).toBeTruthy();
    expect(document.documentElement.lang).toBe('da');
  });

  it('ignores single keys typed into a field', async () => {
    renderWithLocale(<App />);
    await screen.findByRole('heading', { level: 1, name: "Ohm's law and power" });
    const field = screen.getAllByRole('textbox')[0];
    expect(field).toBeDefined();
    key('t', field);
    expect(usePreferences.getState().theme).toBe('system');
  });

  it('runs and pauses a simulator with Space', async () => {
    at('#/signal-generator');
    renderWithLocale(<App />);
    const transport = await screen.findByRole('button', { name: /^(Play|Pause)$/ }, SLOW);
    const before = transport.textContent;
    act(() => {
      key(' ');
    });
    expect(transport.textContent).not.toBe(before);
  });
});

describe('when a tool fails', () => {
  const entry = toolEntryById('ohms-law');
  if (!entry) throw new Error('ohms-law is missing from the index');

  function Thrower({ error }: { readonly error: Error }): never {
    throw error;
  }

  /** Throws until told otherwise, the way a fetch fails until the connection is back. */
  function Flaky({ error }: { readonly error: Error }) {
    const [fixed, setFixed] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setFixed(true)}>
          fix
        </button>
        <ToolBoundary entry={entry!} onReset={() => undefined}>
          {fixed ? <p>loaded</p> : <Thrower error={error} />}
        </ToolBoundary>
      </>
    );
  }

  it('says a tool did not load, and tries again on request', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <LocaleProvider>
        <Flaky error={new ToolLoadError('ohms-law', new Error('Failed to fetch'))} />
      </LocaleProvider>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('This tool did not load')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload Bench' })).toBeTruthy();

    fireEvent.click(screen.getByText('fix'));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('loaded')).toBeTruthy();
  });

  it('says a tool crashed, keeps the rest of the page, and offers the worked example', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onReset = vi.fn();
    renderWithLocale(
      <ToolBoundary entry={entry} onReset={onReset}>
        <Thrower error={new Error('boom')} />
      </ToolBoundary>,
    );
    expect(screen.getByText('This tool hit a problem')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: "Ohm's law and power" })).toBeTruthy();
    expect(screen.getByText('boom')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load worked example' }));
    expect(onReset).toHaveBeenCalledOnce();
  });
});

describe('offline and updates', () => {
  it('says when Bench has been saved for offline use', () => {
    useAppUpdate.setState({ status: 'offline-ready' });
    renderWithLocale(<UpdateChip />);
    expect(screen.getByText(/works without a connection/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('offers a waiting build without reloading by itself, and can be dismissed', () => {
    useAppUpdate.setState({ status: 'update-ready' });
    renderWithLocale(<UpdateChip />);
    expect(screen.getByText('A new version of Bench is ready.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
