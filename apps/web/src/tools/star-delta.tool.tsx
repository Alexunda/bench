import { deltaToStar, formatQuantityText, starToDelta } from '@bench/core';

import { Junction, Resistor, Schematic, Terminal } from '../components/Schematic.js';
import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolVisualiseProps } from './types.js';

/**
 * Star–delta, both ways on one page: type the star and read the delta, or the other way round.
 *
 * Both relations are on the page together, so whichever side was typed, the other is derived —
 * and typing both at once is checked for agreement like any over-determined input.
 */

/** The three nodes, the same place in both drawings, so a reader can lay one over the other. */
const A = [110, 24] as const;
const B = [30, 160] as const;
const C = [190, 160] as const;
const CENTRE = [110, 112] as const;

function StarAndDelta({ outcome }: ToolVisualiseProps) {
  const { t } = useLocale();
  const value = (id: string) => {
    const found = outcome.values.get(id);
    return found ? formatQuantityText(found) : undefined;
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.starDelta.title')}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <figure className="flex flex-col gap-1">
          <Schematic label={t('ui.starDelta.starLabel')} width={260} height={190}>
            <Resistor from={CENTRE} to={A} name="Ra" value={value('Ra')} />
            <Resistor from={CENTRE} to={B} name="Rb" value={value('Rb')} />
            <Resistor from={CENTRE} to={C} name="Rc" value={value('Rc')} side="right" />
            <Junction x={CENTRE[0]} y={CENTRE[1]} />
            <Terminal x={A[0]} y={A[1]} name="a" />
            <Terminal x={B[0]} y={B[1]} name="b" />
            <Terminal x={C[0]} y={C[1]} name="c" />
          </Schematic>
          <figcaption className="text-xs text-dim">{t('ui.starDelta.star')}</figcaption>
        </figure>
        <figure className="flex flex-col gap-1">
          <Schematic label={t('ui.starDelta.deltaLabel')} width={260} height={190}>
            <Resistor from={A} to={B} name="Rab" value={value('Rab')} />
            <Resistor from={B} to={C} name="Rbc" value={value('Rbc')} side="right" />
            <Resistor from={C} to={A} name="Rca" value={value('Rca')} />
            <Terminal x={A[0]} y={A[1]} name="a" />
            <Terminal x={B[0]} y={B[1]} name="b" />
            <Terminal x={C[0]} y={C[1]} name="c" />
          </Schematic>
          <figcaption className="text-xs text-dim">{t('ui.starDelta.delta')}</figcaption>
        </figure>
      </div>
      <p className="text-sm text-dim">{t('ui.starDelta.mnemonic')}</p>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'star-delta',
  title: { da: 'Stjerne–trekant', en: 'Star–delta' },
  blurb: {
    da: 'Omregn tre modstande i stjerne til trekant eller omvendt — for at løse et net, der hverken er serie eller parallel.',
    en: 'Turn three resistors in star into delta or back — to untangle a network that is neither series nor parallel.',
  },
  category: 'network',
  courses: ['34600'],
  keywords: {
    da: ['stjerne', 'trekant', 'y', 'delta', 'omregning', 'bro', 'netværk'],
    en: ['star', 'delta', 'wye', 'y-delta', 'pi-t', 'transformation', 'bridge', 'network'],
  },
  relations: [starToDelta, deltaToStar],
  rules: [],
  variables: ['Ra', 'Rb', 'Rc', 'Rab', 'Rbc', 'Rca'],
  // 10, 20 and 30 Ω in star: a delta of 36.7, 110 and 55 Ω, each over the resistor opposite.
  example: { Ra: '10', Rb: '20', Rc: '30' },
  eSeries: 'E24',
  visualise: StarAndDelta,
};
