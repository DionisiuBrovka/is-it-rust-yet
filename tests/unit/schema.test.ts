import { describe, expect, it } from 'vitest';
import { projectSchema } from '../../src/lib/schema';

const minimal = {
  name: 'Example Tool',
  description: 'A fictional tool.',
  category: 'cli-tools',
  languages: ['C'],
  status: 'rewritten',
  updatedAt: '2026-01-02',
};

describe('projectSchema', () => {
  it('parses a minimal valid project', () => {
    const result = projectSchema.safeParse(minimal);
    expect(result.success).toBe(true);
  });

  it('applies defaults for optional collections', () => {
    const result = projectSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.alternatives).toEqual([]);
    expect(result.data.tags).toEqual([]);
    expect(result.data.sources).toEqual([]);
  });

  it('coerces updatedAt into a Date', () => {
    const result = projectSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.updatedAt).toBeInstanceOf(Date);
    expect(result.data.updatedAt.toISOString().slice(0, 10)).toBe('2026-01-02');
  });

  it('accepts a kebab-case id', () => {
    const result = projectSchema.safeParse({ ...minimal, id: 'example-tool' });
    expect(result.success).toBe(true);
  });

  it('rejects a non-kebab-case id', () => {
    const result = projectSchema.safeParse({ ...minimal, id: 'Bad_Id' });
    expect(result.success).toBe(false);
  });

  it.each([
    ['unknown status', { status: 'maybe' }],
    ['unknown category', { category: 'kitchen-sink' }],
    ['invalid website url', { website: 'not a url' }],
    ['invalid repository url', { repository: 'example' }],
  ])('rejects %s', (_label, overrides) => {
    const result = projectSchema.safeParse({ ...minimal, ...overrides });
    expect(result.success).toBe(false);
  });

  it('defaults languages to an empty list', () => {
    const result = projectSchema.safeParse({ ...minimal, languages: undefined });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.languages).toEqual([]);
  });

  it('validates alternatives', () => {
    const validAlternative = {
      name: 'tool-rs',
      description: 'A Rust rewrite.',
      status: 'in-progress',
      implementationType: 'official',
      compatibility: 'partial',
    };

    const ok = projectSchema.safeParse({
      ...minimal,
      alternatives: [validAlternative],
    });
    expect(ok.success).toBe(true);

    const missingName = projectSchema.safeParse({
      ...minimal,
      alternatives: [{ ...validAlternative, name: '' }],
    });
    expect(missingName.success).toBe(false);

    const badCompat = projectSchema.safeParse({
      ...minimal,
      alternatives: [{ ...validAlternative, compatibility: 'extreme' }],
    });
    expect(badCompat.success).toBe(false);
  });

  it('validates sources', () => {
    const ok = projectSchema.safeParse({
      ...minimal,
      sources: [{ label: 'Release notes', url: 'https://example.org/notes' }],
    });
    expect(ok.success).toBe(true);

    const missingUrl = projectSchema.safeParse({
      ...minimal,
      sources: [{ label: 'Release notes' }],
    });
    expect(missingUrl.success).toBe(false);
  });
});
