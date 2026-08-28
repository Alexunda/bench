import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App.js';

describe('App', () => {
  it('renders the Phase 0 scaffold and resolves the core workspace package', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Bench' })).toBeDefined();
    expect(screen.getByText('@bench/core')).toBeDefined();
  });
});
