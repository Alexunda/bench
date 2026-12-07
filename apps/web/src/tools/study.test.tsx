import { formatQuantityText, generateProblem } from '@bench/core';
import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Rail } from '../components/Rail.js';
import { renderWithLocale } from '../test-support/render.js';
import { summarise, usePracticeLog } from '../state/practice-log.js';
import { usePreferences } from '../state/preferences.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

/**
 * The learning layer: the generated formula sheet, the practice mode and its log, the
 * step-by-step toggle, and the course filter that narrows all of it.
 */

/** Renders a tool with its params in state, because these tools navigate as you use them. */
function Live({ id, initial }: { readonly id: string; readonly initial: Record<string, string> }) {
  const tool = toolById(id);
  if (!tool) throw new Error(`no tool ${id}`);
  const [params, setParams] = useState<Readonly<Record<string, string>>>(initial);
  return <ToolPage tool={tool} params={params} onParamsChange={setParams} />;
}

function show(id: string, initial: Record<string, string> = {}, locale: 'da' | 'en' = 'en') {
  const tool = toolById(id);
  if (!tool) throw new Error(`no tool ${id}`);
  return renderWithLocale(<Live id={id} initial={{ ...tool.example, ...initial }} />, locale);
}

/** A missing dictionary key renders as the key itself, which looks like this. */
const RAW_KEY = /\b(ui|relation|category|variable)\.[a-zA-Z]+\.[a-zA-Z.]+/;

describe('formula sheet', () => {
  it('prints every relation in the registry, grouped by category', () => {
    show('formula-sheet');

    expect(screen.getByText("Ohm's law and power")).toBeDefined();
    expect(screen.getByText('Voltage divider, loaded')).toBeDefined();
    expect(screen.getByText('Conductor resistance')).toBeDefined();
    expect(screen.getByText('DC')).toBeDefined();
  });

  it('says when a formula holds, which is the half a sheet usually leaves out', () => {
    show('formula-sheet');
    expect(
      screen.getByText(/Only while nothing is drawn from the tap/, { exact: false }),
    ).toBeDefined();
  });

  it('legends the symbols it prints', () => {
    show('formula-sheet');
    // Ohm's law prints V, I, R and P, and says what each is — with its unit beside it.
    expect(screen.getAllByText(/Resistance \[Ω\]/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Power \[W\]/).length).toBeGreaterThan(0);
  });

  it('shows the rearrangements only when asked', () => {
    const { container } = show('formula-sheet');
    const before = container.querySelectorAll('.katex').length;

    fireEvent.click(screen.getByRole('button', { name: 'Also every rearrangement' }));
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(before);
  });

  it('prints 02138’s own section, and nothing of 34600’s', () => {
    show('formula-sheet', { course: '02138' });

    expect(screen.getByText('Noise margins')).toBeDefined();
    expect(screen.getByText('Ripple counter settling time')).toBeDefined();
    expect(screen.queryByText("Ohm's law and power")).toBeNull();
  });

  it('is honest about a course whose relations do not exist yet', () => {
    show('formula-sheet', { course: '02002' });

    expect(screen.getByText(/02002 has no relations yet/)).toBeDefined();
    expect(screen.queryByText("Ohm's law and power")).toBeNull();
  });

  it.each(['en', 'da'] as const)('leaves no untranslated key on the page in %s', (locale) => {
    const { container } = show('formula-sheet', {}, locale);
    expect(container.textContent ?? '').not.toMatch(RAW_KEY);
  });
});

describe('practice', () => {
  const SEED = '4711';

  it('states a problem drawn from the relations, and what to find', () => {
    show('practice', { seed: SEED });
    const problem = generateProblem({ seed: Number(SEED), depth: 'any' });

    expect(screen.getByText('Given')).toBeDefined();
    expect(screen.getByText(/^Find /)).toBeDefined();
    for (const given of problem.given) {
      expect(screen.getAllByText(given.text).length).toBeGreaterThan(0);
    }
  });

  it('marks the right answer right, and logs it', () => {
    show('practice', { seed: SEED });
    const problem = generateProblem({ seed: Number(SEED), depth: 'any' });

    // The answer field is the only text input on the page.
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: formatQuantityText(problem.expected) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Correct.')).toBeDefined();
    expect(usePracticeLog.getState().attempts).toHaveLength(1);
    expect(usePracticeLog.getState().attempts[0]?.correct).toBe(true);
  });

  it('marks a wrong answer wrong, says what it was, and shows the work', () => {
    show('practice', { seed: SEED });
    const problem = generateProblem({ seed: Number(SEED), depth: 'any' });
    const wrong = formatQuantityText({
      value: problem.expected.value * 2,
      unit: problem.expected.unit,
    });

    fireEvent.change(screen.getByRole('textbox'), { target: { value: wrong } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText(/Not quite/)).toBeDefined();
    expect(usePracticeLog.getState().attempts[0]?.correct).toBe(false);
    // The worked answer, from the same derivations every calculator shows.
    expect(document.querySelectorAll('.katex').length).toBeGreaterThan(0);
  });

  it('keeps a log of which relations go wrong, worst first', () => {
    const attempts = [
      { at: 1, relationId: 'ohm.law', solutionKey: 'R(I,V)', target: 'R', seed: 1, correct: true },
      { at: 2, relationId: 'ohm.law', solutionKey: 'R(I,V)', target: 'R', seed: 2, correct: true },
      {
        at: 3,
        relationId: 'led.seriesResistor',
        solutionKey: 'Rs(If,Vf,Vs)',
        target: 'Rs',
        seed: 3,
        correct: false,
      },
    ];

    expect(summarise(attempts).map((score) => score.relationId)).toEqual([
      'led.seriesResistor',
      'ohm.law',
    ]);
    expect(summarise(attempts)[0]?.accuracy).toBe(0);
    expect(summarise([])).toEqual([]);
  });

  it('has nothing to ask about a course with no relations, and says so', () => {
    show('practice', { seed: SEED, course: '02002' });
    expect(screen.getByText(/No questions for 02002 yet/)).toBeDefined();
  });

  it('asks 02138 a question from its own relations', () => {
    show('practice', { seed: SEED, course: '02138' });
    expect(screen.queryByText(/No questions for 02138 yet/)).toBeNull();
    expect(screen.getByRole('button', { name: /check/i })).toBeDefined();
  });

  it.each(['en', 'da'] as const)('leaves no untranslated key on the page in %s', (locale) => {
    const { container } = show('practice', { seed: SEED }, locale);
    expect(container.textContent ?? '').not.toMatch(RAW_KEY);
  });
});

describe('step by step', () => {
  it('expands a derivation into the rearrangement that got there', () => {
    show('ohms-law', { V: '12V', I: '500m' });

    expect(screen.queryByText(/Divide both sides by the current/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show the steps' }));
    expect(screen.getByText(/Ohm's law. Divide both sides by the current/)).toBeDefined();
  });

  it('remembers the choice, because it is a preference and not tool state', () => {
    show('ohms-law', { V: '12V', I: '500m' });
    fireEvent.click(screen.getByRole('button', { name: 'Show the steps' }));

    expect(usePreferences.getState().showSteps).toBe(true);
  });
});

describe('course filter', () => {
  it('narrows the rail to one course', () => {
    renderWithLocale(<Rail currentToolId="ohms-law" />);
    expect(screen.getByText("Ohm's law and power")).toBeDefined();

    // The rail follows the preference, so picking a course re-renders what is already there.
    act(() => {
      usePreferences.setState({ course: '02138' });
    });

    expect(screen.queryByText("Ohm's law and power")).toBeNull();
    expect(screen.getByText('GPIO blink')).toBeDefined();
    expect(screen.getByText('Practice')).toBeDefined();
  });

  it('keeps the study tools in both courses, because they cover both', () => {
    expect(toolById('formula-sheet')?.courses).toEqual(['34600', '02138']);
    expect(toolById('practice')?.courses).toEqual(['34600', '02138']);
  });
});
