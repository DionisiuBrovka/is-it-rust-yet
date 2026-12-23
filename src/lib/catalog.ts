import type { CollectionEntry } from 'astro:content';
import {
  CATEGORY_LABELS,
  DEFAULT_SORT_DIR,
  DEFAULT_SORT_KEY,
  STATUS_LABELS,
  STATUS_ORDER,
} from './constants';
import type { Project, Status } from './schema';
import type { SortDir, SortKey } from './constants';

export type ProjectEntry = CollectionEntry<'projects'> | CollectionEntry<'fixtureProjects'>;

/** Flattened, render-ready projection of a project entry. */
export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  category: Project['category'];
  categoryLabel: string;
  languages: string[];
  status: Status;
  statusLabel: string;
  alternativeNames: string[];
  /** Highest star count across Rust alternatives, or null when unknown. */
  stars: number | null;
  tags: string[];
  updatedAt: Date;
  repository?: string;
  website?: string;
  /** Base-less detail-page URL; wrap with `withBase()` when rendering. */
  url: string;
  /** Lower-cased blob used for instant client-side search. */
  searchText: string;
}

export function toCatalogItem(entry: ProjectEntry): CatalogItem {
  const data = entry.data;
  const starValues = data.alternatives
    .map((alternative) => alternative.stars)
    .filter((stars): stars is number => typeof stars === 'number');

  const alternativeNames = data.alternatives.map((alternative) => alternative.name);

  const searchText = [
    data.name,
    data.description,
    CATEGORY_LABELS[data.category],
    ...data.languages,
    ...data.tags,
    ...alternativeNames,
    entry.id,
  ]
    .join(' ')
    .toLowerCase();

  return {
    id: entry.id,
    name: data.name,
    description: data.description,
    category: data.category,
    categoryLabel: CATEGORY_LABELS[data.category],
    languages: data.languages,
    status: data.status,
    statusLabel: STATUS_LABELS[data.status],
    alternativeNames,
    stars: starValues.length > 0 ? Math.max(...starValues) : null,
    tags: data.tags,
    updatedAt: data.updatedAt,
    ...(data.repository !== undefined ? { repository: data.repository } : {}),
    ...(data.website !== undefined ? { website: data.website } : {}),
    url: `/projects/${entry.id}/`,
    searchText,
  };
}

export interface CatalogFilters {
  query?: string;
  category?: string;
  status?: string;
  language?: string;
}

export function matchesFilters(item: CatalogItem, filters: CatalogFilters): boolean {
  if (filters.category && item.category !== filters.category) return false;
  if (filters.status && item.status !== filters.status) return false;
  if (filters.language) {
    const wanted = filters.language.toLowerCase();
    if (!item.languages.some((language) => language.toLowerCase() === wanted)) return false;
  }

  const query = filters.query?.trim().toLowerCase();
  if (query) {
    const tokens = query.split(/\s+/).filter(Boolean);
    if (!tokens.every((token) => item.searchText.includes(token))) return false;
  }

  return true;
}

export function filterItems(items: CatalogItem[], filters: CatalogFilters): CatalogItem[] {
  return items.filter((item) => matchesFilters(item, filters));
}

/** Stable sort with a name tie-breaker; stars of null sort last. */
export function sortItems(
  items: CatalogItem[],
  key: SortKey = DEFAULT_SORT_KEY,
  dir: SortDir = DEFAULT_SORT_DIR,
): CatalogItem[] {
  const factor = dir === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    let result = 0;
    switch (key) {
      case 'name':
        result = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
        break;
      case 'language':
        result = a.languages
          .join(', ')
          .localeCompare(b.languages.join(', '), 'en', { sensitivity: 'base' });
        break;
      case 'category':
        result = a.category.localeCompare(b.category);
        break;
      case 'status':
        result = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
        break;
      case 'stars':
        result = (a.stars ?? -1) - (b.stars ?? -1);
        break;
    }
    if (result === 0) result = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
    return result * factor;
  });
}

export interface CatalogFacets {
  categories: { value: Project['category']; label: string }[];
  statuses: { value: Status; label: string }[];
  languages: string[];
}

/** Filter options derived from the actual data, in canonical order. */
export function extractFacets(items: CatalogItem[]): CatalogFacets {
  const categories = new Set(items.map((item) => item.category));
  const statuses = new Set(items.map((item) => item.status));
  const languages = new Set<string>();
  for (const item of items) {
    for (const language of item.languages) languages.add(language);
  }

  return {
    categories: [...categories]
      .sort(
        (a, b) => Object.keys(CATEGORY_LABELS).indexOf(a) - Object.keys(CATEGORY_LABELS).indexOf(b),
      )
      .map((value) => ({ value, label: CATEGORY_LABELS[value] })),
    statuses: STATUS_ORDER.filter((status) => statuses.has(status)).map((value) => ({
      value,
      label: STATUS_LABELS[value],
    })),
    languages: [...languages].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })),
  };
}
