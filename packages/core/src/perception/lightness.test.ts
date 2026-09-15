import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { lightnessFromLuminance, luminanceFromLightness } from './lightness.js';

describe('CIE L*', () => {
  it.each([
    { y: 0, l: 0, why: 'black' },
    { y: 1, l: 100, why: 'reference white' },
    { y: 0.18, l: 49.496, why: 'photographic mid-grey: 18% of the light, half the lightness' },
    { y: 0.5, l: 76.069, why: 'half the light is three quarters of the brightness' },
    { y: 0.1, l: 37.842, why: '10% duty looks like 38%, not 10%' },
    { y: 0.01, l: 8.9914, why: '1% duty is still clearly visible' },
  ])('Y = $y gives L* = $l ($why)', ({ y, l }) => {
    expectClose(lightnessFromLuminance(y), l, 1e-4);
  });

  it('uses the linear toe below (6/29)³, where a cube root would be infinitely steep', () => {
    const y = 0.005;
    expectClose(lightnessFromLuminance(y), (29 / 3) ** 3 * y, 1e-12);
  });

  it('is continuous where the two pieces meet', () => {
    const joint = (6 / 29) ** 3;
    expectClose(lightnessFromLuminance(joint * (1 - 1e-9)), lightnessFromLuminance(joint), 1e-6);
    expectClose(lightnessFromLuminance(joint * (1 + 1e-9)), lightnessFromLuminance(joint), 1e-6);
  });

  it('is never linear: every duty cycle between the ends looks brighter than its share', () => {
    for (let duty = 0.01; duty < 1; duty += 0.01) {
      expect(lightnessFromLuminance(duty) / 100).toBeGreaterThan(duty);
    }
  });

  it('increases strictly, so a brighter LED never reads as dimmer', () => {
    let previous = -1;
    for (let i = 0; i <= 1000; i += 1) {
      const value = lightnessFromLuminance(i / 1000);
      expect(value).toBeGreaterThan(previous);
      previous = value;
    }
  });

  it.each([
    { y: -0.5, l: 0, why: 'darker than black clamps to black' },
    { y: 7, l: 100, why: 'brighter than white clamps to white' },
  ])('clamps Y = $y to $l ($why)', ({ y, l }) => {
    expect(lightnessFromLuminance(y)).toBe(l);
  });

  it.each([{ y: 0 }, { y: 0.002 }, { y: 0.18 }, { y: 0.5 }, { y: 0.93 }, { y: 1 }])(
    'round-trips Y = $y through the inverse',
    ({ y }) => {
      expectClose(luminanceFromLightness(lightnessFromLuminance(y)), y, 1e-12);
    },
  );

  it('clamps the inverse too', () => {
    expect(luminanceFromLightness(-3)).toBe(0);
    expect(luminanceFromLightness(250)).toBe(1);
  });
});
