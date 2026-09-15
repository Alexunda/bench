import type { SignalBuffer } from '@bench/core';
import { useMemo } from 'react';

import { readScopeSettings, type ScopeBinding, type ScopeSettings } from './scope-settings.js';

/** The scope's controls, parsed from the URL. The scope and the logic analyser both call this. */
export function useScopeSettings(
  buffer: SignalBuffer,
  dt: number,
  binding: ScopeBinding,
): ScopeSettings {
  const { params, defaults } = binding;
  return useMemo(
    () => readScopeSettings(params, buffer.channels, { dt, capacity: buffer.capacity }, defaults),
    [params, buffer, dt, defaults],
  );
}
