import { describe, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import {
  amplitudeRatioToDecibels,
  dbmToWatts,
  decibelsToAmplitudeRatio,
  decibelsToPowerRatio,
  powerRatioToDecibels,
  wattsToDbm,
} from './decibel.js';

describe('decibels', () => {
  it.each([
    { ratio: 1, db: 0, why: 'no change' },
    { ratio: 2, db: 3.0103, why: 'doubling the power is the famous 3 dB' },
    { ratio: 10, db: 10, why: 'a decade of power' },
    { ratio: 1000, db: 30, why: 'three decades' },
    { ratio: 0.5, db: -3.0103, why: 'halving' },
  ])('a power ratio of $ratio is $db dB ($why)', ({ ratio, db }) => {
    expectClose(powerRatioToDecibels(ratio), db, 1e-4);
    expectClose(decibelsToPowerRatio(db), ratio, 1e-4);
  });

  it.each([
    { ratio: 2, db: 6.0206, why: 'doubling a voltage is 6 dB, not 3 — the classic mistake' },
    { ratio: 10, db: 20, why: 'a decade of amplitude' },
    { ratio: 0.7071, db: -3.0103, why: 'the −3 dB corner is 1/√2 in amplitude' },
  ])('an amplitude ratio of $ratio is $db dB ($why)', ({ ratio, db }) => {
    expectClose(amplitudeRatioToDecibels(ratio), db, 1e-3);
    expectClose(decibelsToAmplitudeRatio(db), ratio, 1e-3);
  });

  it.each([
    { watts: 1e-3, dbm: 0, why: 'one milliwatt is the reference' },
    { watts: 1, dbm: 30, why: 'one watt' },
    { watts: 1e-6, dbm: -30, why: 'one microwatt' },
    { watts: 0.1, dbm: 20, why: '100 mW' },
  ])('$watts W is $dbm dBm ($why)', ({ watts, dbm }) => {
    expectClose(wattsToDbm(watts), dbm, 1e-9);
    expectClose(dbmToWatts(dbm), watts, 1e-9);
  });
});
