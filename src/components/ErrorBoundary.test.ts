import { describe, expect, it } from 'vitest';
import { isNetworkError } from './ErrorBoundary';

describe('isNetworkError', () => {
  it('spots failed page-file downloads', () => {
    expect(isNetworkError(new Error('Failed to fetch dynamically imported module: https://x/assets/A.js'))).toBe(true);
    expect(isNetworkError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isNetworkError(new Error('Failed to fetch'))).toBe(true);
  });
  it('leaves real bugs alone', () => {
    expect(isNetworkError(new Error("Cannot read properties of undefined (reading 'map')"))).toBe(false);
    expect(isNetworkError(null)).toBe(false);
  });
});
