import { describe, expect, it } from 'vitest';
import { formatDate, formatStars } from '../../src/lib/format';

describe('formatStars', () => {
  it('renders unknown star counts as an em dash', () => {
    expect(formatStars(null)).toBe('—');
    expect(formatStars(undefined)).toBe('—');
  });

  it('keeps numbers below 1000 as-is', () => {
    expect(formatStars(0)).toBe('0');
    expect(formatStars(942)).toBe('942');
  });

  it('abbreviates thousands with one decimal', () => {
    expect(formatStars(1234)).toBe('1.2k');
    expect(formatStars(9999)).toBe('10.0k');
  });

  it('rounds larger numbers to whole thousands', () => {
    expect(formatStars(12_345)).toBe('12k');
    expect(formatStars(25_400)).toBe('25k');
  });
});

describe('formatDate', () => {
  it('renders compact ISO dates', () => {
    expect(formatDate(new Date('2026-11-20T00:00:00Z'))).toBe('2026-11-20');
  });
});
