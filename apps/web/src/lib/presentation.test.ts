import { describe, expect, it } from 'vitest';
import { normalizePathname, tehranDateTime } from './presentation';

describe('presentation helpers', () => {
  it('formats the same instant in Tehran with Persian calendar parts', () => {
    const result = tehranDateTime(new Date('2026-12-22T08:05:00.000Z'));
    expect(result.date).toContain('سه‌شنبه');
    expect(result.time).toBe('۱۱:۳۵');
  });

  it('normalizes a trailing slash without changing the root path', () => {
    expect(normalizePathname('/stories/')).toBe('/stories');
    expect(normalizePathname('/')).toBe('/');
  });
});
