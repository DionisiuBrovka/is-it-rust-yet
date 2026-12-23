import type { Category, Compatibility, ImplementationType, Status } from './schema';

/** Display labels for categories, in catalog (filter) order. */
export const CATEGORY_LABELS: Record<Category, string> = {
  'operating-systems': 'Operating Systems',
  'system-utilities': 'System Utilities',
  'cli-tools': 'CLI Tools',
  'development-tools': 'Development Tools',
  databases: 'Databases',
  networking: 'Networking',
  web: 'Web',
  browsers: 'Browsers',
  'desktop-applications': 'Desktop Applications',
  multimedia: 'Multimedia',
  games: 'Games',
  security: 'Security',
  infrastructure: 'Infrastructure',
  libraries: 'Libraries',
  other: 'Other',
};

export const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS) as Category[];

/** Statuses in display order (best → worst). */
export const STATUS_ORDER: readonly Status[] = [
  'rewritten',
  'in-progress',
  'partial',
  'not-yet',
  'abandoned',
];

export const STATUS_LABELS: Record<Status, string> = {
  rewritten: 'Rewritten',
  'in-progress': 'In progress',
  partial: 'Partial',
  'not-yet': 'Not yet',
  abandoned: 'Abandoned',
};

/** Short CSS-variable name per status, used by badges and the stats bar. */
export const STATUS_COLOR_VAR: Record<Status, string> = {
  rewritten: 'var(--st-rewritten)',
  'in-progress': 'var(--st-progress)',
  partial: 'var(--st-partial)',
  'not-yet': 'var(--st-notyet)',
  abandoned: 'var(--st-abandoned)',
};

export const IMPLEMENTATION_TYPE_LABELS: Record<ImplementationType, string> = {
  official: 'Official rewrite',
  independent: 'Independent alternative',
  reimplementation: 'Compatible reimplementation',
  migration: 'Partial migration',
};

/** Compatibility levels, worst → best (used for the meter blocks). */
export const COMPATIBILITY_ORDER: readonly Compatibility[] = [
  'none',
  'low',
  'partial',
  'high',
  'drop-in',
];

export const COMPATIBILITY_LABELS: Record<Compatibility, string> = {
  none: 'None',
  low: 'Low',
  partial: 'Partial',
  high: 'High',
  'drop-in': 'Drop-in',
};

export const SORT_KEYS = ['name', 'language', 'category', 'status', 'stars'] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = 'asc' | 'desc';
export const DEFAULT_SORT_KEY: SortKey = 'name';
export const DEFAULT_SORT_DIR: SortDir = 'asc';
