import { describe, expect, it } from 'vitest';

import { CORE_PACKAGE } from './index.js';

describe('@bench/core', () => {
  it('exposes its package marker', () => {
    expect(CORE_PACKAGE).toBe('@bench/core');
  });
});
