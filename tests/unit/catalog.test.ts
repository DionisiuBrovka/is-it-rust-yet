import { describe, expect, it } from 'vitest';
import {
  extractFacets,
  filterItems,
  matchesFilters,
  sortItems,
  toCatalogItem,
  type ProjectEntry,
} from '../../src/lib/catalog';
import { projectSchema } from '../../src/lib/schema';
import type { Project } from '../../src/lib/schema';

function makeEntry(id: string, overrides: Partial<Project> = {}): ProjectEntry {
  const base: Record<string, unknown> = {
    name: `Project ${id}`,
    description: `Description for ${id}`,
    category: 'cli-tools',
    languages: ['C'],
    status: 'not-yet',
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
  const data = projectSchema.parse(base) as Project;
  // toCatalogItem only reads `id` and `data`; the rest of the entry shape is
  // irrelevant for these unit tests.
  return { id, data } as unknown as ProjectEntry;
}

const alternative = (name: string, stars?: number) => ({
  name,
  description: `Rust implementation ${name}`,
  status: 'in-progress' as const,
  implementationType: 'independent' as const,
  compatibility: 'partial' as const,
  ...(stars !== undefined ? { stars } : {}),
});

describe('toCatalogItem', () => {
  it('maps entry fields onto a render-ready item', () => {
    const item = toCatalogItem(
      makeEntry('example-tool', {
        name: 'Example Tool',
        description: 'A fictional tool.',
        category: 'databases',
        languages: ['C', 'C++'],
        tags: ['storage'],
        repository: 'https://github.com/example/example-tool',
        website: 'https://example.org/example-tool',
      }),
    );

    expect(item.id).toBe('example-tool');
    expect(item.name).toBe('Example Tool');
    expect(item.url).toBe('/projects/example-tool/');
    expect(item.categoryLabel).toBe('Databases');
    expect(item.statusLabel).toBe('Not yet');
    expect(item.repository).toBe('https://github.com/example/example-tool');
    expect(item.website).toBe('https://example.org/example-tool');
  });

  it('leaves optional links undefined when absent', () => {
    const item = toCatalogItem(makeEntry('bare'));
    expect(item.repository).toBeUndefined();
    expect(item.website).toBeUndefined();
    expect(item.stars).toBeNull();
  });

  it('uses the highest star count across alternatives', () => {
    const item = toCatalogItem(
      makeEntry('multi', {
        alternatives: [alternative('tool-rs', 5), alternative('quicktool', 42)],
      }),
    );
    expect(item.stars).toBe(42);
    expect(item.alternativeNames).toEqual(['tool-rs', 'quicktool']);
  });

  it('builds a searchable blob from the interesting fields', () => {
    const item = toCatalogItem(
      makeEntry('searchable', {
        name: 'Rust Parser',
        description: 'A parser.',
        tags: ['parsing'],
        languages: ['C'],
        alternatives: [alternative('parser-rs')],
      }),
    );

    for (const needle of ['rust parser', 'parser-rs', 'parsing', 'c', 'searchable']) {
      expect(item.searchText).toContain(needle);
    }
  });
});

describe('matchesFilters / filterItems', () => {
  const item = toCatalogItem(
    makeEntry('filterable', {
      name: 'Rust Parser',
      description: 'A parser.',
      category: 'development-tools',
      languages: ['C'],
      tags: ['parsing'],
    }),
  );

  it('matches query tokens (AND semantics, case-insensitive)', () => {
    expect(matchesFilters(item, { query: 'rust' })).toBe(true);
    expect(matchesFilters(item, { query: 'RUST PARSER' })).toBe(true);
    expect(matchesFilters(item, { query: 'rust java' })).toBe(false);
    expect(matchesFilters(item, { query: '   ' })).toBe(true);
  });

  it('matches category and status exactly', () => {
    expect(matchesFilters(item, { category: 'development-tools' })).toBe(true);
    expect(matchesFilters(item, { category: 'databases' })).toBe(false);
    expect(matchesFilters(item, { status: 'not-yet' })).toBe(true);
    expect(matchesFilters(item, { status: 'rewritten' })).toBe(false);
  });

  it('matches languages case-insensitively', () => {
    expect(matchesFilters(item, { language: 'c' })).toBe(true);
    expect(matchesFilters(item, { language: 'C' })).toBe(true);
    expect(matchesFilters(item, { language: 'rust' })).toBe(false);
  });

  it('combines filters', () => {
    expect(
      filterItems([item], { query: 'parser', category: 'development-tools', language: 'c' }),
    ).toHaveLength(1);
    expect(filterItems([item], { query: 'parser', category: 'databases' })).toHaveLength(0);
  });
});

describe('sortItems', () => {
  const alpha = toCatalogItem(makeEntry('alpha', { name: 'alpha' }));
  const zebra = toCatalogItem(makeEntry('zebra', { name: 'zebra' }));
  const mid = toCatalogItem(makeEntry('mid', { name: 'mid', status: 'rewritten' }));

  it('sorts by name ascending and descending', () => {
    expect(sortItems([zebra, alpha, mid], 'name', 'asc').map((i) => i.id)).toEqual([
      'alpha',
      'mid',
      'zebra',
    ]);
    expect(sortItems([alpha, mid, zebra], 'name', 'desc').map((i) => i.id)).toEqual([
      'zebra',
      'mid',
      'alpha',
    ]);
  });

  it('sorts by status in canonical order (rewritten first)', () => {
    const sorted = sortItems([zebra, alpha, mid], 'status', 'asc');
    expect(sorted.at(0)?.id).toBe('mid');
  });

  it('treats missing stars as -1', () => {
    const withStars = toCatalogItem(
      makeEntry('with-stars', {
        name: 'with-stars',
        alternatives: [alternative('x', 42)],
      }),
    );
    const sorted = sortItems([withStars, alpha], 'stars', 'asc');
    expect(sorted.map((i) => i.id)).toEqual(['alpha', 'with-stars']);

    const descending = sortItems([alpha, withStars], 'stars', 'desc');
    expect(descending.map((i) => i.id)).toEqual(['with-stars', 'alpha']);
  });
});

describe('extractFacets', () => {
  it('derives options in canonical order', () => {
    const items = [
      toCatalogItem(
        makeEntry('db', {
          category: 'databases',
          languages: ['C', 'Rust'],
          status: 'rewritten',
        }),
      ),
      toCatalogItem(
        makeEntry('cli', { category: 'cli-tools', languages: ['C'], status: 'partial' }),
      ),
      toCatalogItem(
        makeEntry('cli2', { category: 'cli-tools', languages: ['C'], status: 'in-progress' }),
      ),
    ];

    const facets = extractFacets(items);

    expect(facets.categories.map((c) => c.value)).toEqual(['cli-tools', 'databases']);
    expect(facets.statuses.map((s) => s.value)).toEqual(['rewritten', 'in-progress', 'partial']);
    expect(facets.languages).toEqual(['C', 'Rust']);
  });
});
