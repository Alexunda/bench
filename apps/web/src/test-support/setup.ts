import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library's automatic cleanup only runs when `globals` is enabled. This project
// imports its test helpers explicitly, so the teardown is explicit too — without it the DOM
// accumulates across tests and every query finds several matches.
afterEach(cleanup);
