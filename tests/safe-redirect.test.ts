import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/lib/safe-redirect';

describe('safeNextPath', () => {
  it('keeps same-site paths', () => {
    expect(safeNextPath('/import')).toBe('/import');
    expect(safeNextPath('/years/abc?x=1')).toBe('/years/abc?x=1');
  });

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'import',
    '/a\nb',
    undefined,
    ['/x'],
  ])('falls back for %s', (value) => expect(safeNextPath(value)).toBe('/dashboard'));
});
