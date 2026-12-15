// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';

import App from './App';

describe('App', () => {
  test('module loads', () => {
    expect(typeof App).toBe('function');
  });
});
