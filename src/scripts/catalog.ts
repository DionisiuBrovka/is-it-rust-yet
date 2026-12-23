/**
 * Catalog filtering / sorting / view controller.
 *
 * The catalog is fully server-rendered (see src/components/Catalog.astro);
 * this module layers instant client-side behaviour on top of the pre-rendered
 * [data-item] elements: search, category/status/language filters, column
 * sorting, sort-direction toggling, table/cards view switching, and URL state
 * (q, cat, status, lang, sort, dir, view) kept in sync via replaceState.
 *
 * Every item exists twice — once as a table row, once as a card article — so
 * visibility toggles and DOM reordering are applied to both view panels.
 */

/** Sort keys; mirrors SORT_KEYS from src/lib/constants.ts. */
const SORT_KEYS = ['name', 'language', 'category', 'status', 'stars'] as const;

type SortKey = (typeof SORT_KEYS)[number];
type SortDir = 'asc' | 'desc';
type ViewMode = 'table' | 'cards';

const DEFAULT_SORT_KEY: SortKey = 'name';
const DEFAULT_SORT_DIR: SortDir = 'asc';

/** All mutable catalog state; the DOM and the URL are projections of it. */
interface CatalogState {
  query: string;
  category: string;
  status: string;
  language: string;
  sortKey: SortKey;
  sortDir: SortDir;
  view: ViewMode;
}

/** Narrow an arbitrary string to one of the known sort keys. */
const isSortKey = (value: string | null): value is SortKey =>
  value !== null && (SORT_KEYS as readonly string[]).includes(value);

/** Read a data-* attribute; a missing attribute reads as ''. */
const readAttr = (element: Element, name: string): string => element.getAttribute(name) ?? '';

/** Parse a numeric data-* attribute, falling back when absent or invalid. */
const readNumber = (element: Element, name: string, fallback: number): number => {
  const value = Number.parseInt(readAttr(element, name), 10);
  return Number.isNaN(value) ? fallback : value;
};

/** localeCompare two items by a data-* attribute (server sort semantics). */
const compareAttr = (
  a: HTMLElement,
  b: HTMLElement,
  attribute: string,
  options?: Intl.CollatorOptions,
): number => readAttr(a, attribute).localeCompare(readAttr(b, attribute), 'en', options);

/**
 * Comparator for the current sort key/direction, mirroring sortItems() in
 * src/lib/catalog.ts: string keys compare locale-aware, status compares the
 * numeric data-status-order index, empty stars sort as -1 (last ascending),
 * and ties always break on the name.
 */
const makeComparator = (
  key: SortKey,
  dir: SortDir,
): ((a: HTMLElement, b: HTMLElement) => number) => {
  const factor = dir === 'asc' ? 1 : -1;
  return (a, b) => {
    let result = 0;
    switch (key) {
      case 'name':
        result = compareAttr(a, b, 'data-name', { sensitivity: 'base' });
        break;
      case 'language':
        result = compareAttr(a, b, 'data-languages', { sensitivity: 'base' });
        break;
      case 'category':
        result = compareAttr(a, b, 'data-category');
        break;
      case 'status':
        result = readNumber(a, 'data-status-order', -1) - readNumber(b, 'data-status-order', -1);
        break;
      case 'stars':
        result = readNumber(a, 'data-stars', -1) - readNumber(b, 'data-stars', -1);
        break;
    }
    if (result === 0) result = compareAttr(a, b, 'data-name', { sensitivity: 'base' });
    return result * factor;
  };
};

/** Does one [data-item] pass the current query and filters? */
const matchesItem = (
  item: HTMLElement,
  tokens: readonly string[],
  category: string,
  status: string,
  language: string,
): boolean => {
  if (category !== '' && readAttr(item, 'data-category') !== category) return false;
  if (status !== '' && readAttr(item, 'data-status') !== status) return false;
  if (language !== '') {
    const languages = readAttr(item, 'data-languages')
      .split(',')
      .map((token) => token.trim().toLowerCase());
    if (!languages.includes(language)) return false;
  }
  if (tokens.length > 0) {
    const haystack = readAttr(item, 'data-search');
    if (!tokens.every((token) => haystack.includes(token))) return false;
  }
  return true;
};

/** Reorder one view panel's items to match the current sort (hidden items move too). */
const reorderPanel = (
  panel: HTMLElement | null,
  compare: (a: HTMLElement, b: HTMLElement) => number,
): void => {
  if (panel === null) return;
  const panelItems = Array.from(panel.querySelectorAll<HTMLElement>('[data-item]'));
  panelItems.sort(compare);
  for (const item of panelItems) {
    item.parentElement?.appendChild(item);
  }
};

/** True when the event target is a text-entry control (or contenteditable). */
const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement ||
  (target instanceof HTMLElement && target.isContentEditable);

export const init = (): void => {
  const root = document.querySelector<HTMLElement>('[data-catalog]');
  if (root === null) return;

  // An empty catalog renders no toolbar at all — nothing to control.
  const searchInput = root.querySelector<HTMLInputElement>('[data-search-input]');
  if (searchInput === null) return;

  const categorySelect = root.querySelector<HTMLSelectElement>('[data-filter-category]');
  const statusSelect = root.querySelector<HTMLSelectElement>('[data-filter-status]');
  const languageSelect = root.querySelector<HTMLSelectElement>('[data-filter-language]');
  const sortSelect = root.querySelector<HTMLSelectElement>('[data-sort-select]');
  const sortDirButton = root.querySelector<HTMLButtonElement>('[data-sort-dir]');
  const resetButton = root.querySelector<HTMLButtonElement>('[data-reset]');
  const resetFiltersButton = root.querySelector<HTMLButtonElement>('[data-reset-filters]');
  const countLabel = root.querySelector<HTMLElement>('[data-count-label]');
  const noResults = root.querySelector<HTMLElement>('[data-no-results]');
  const tablePanel = root.querySelector<HTMLElement>('[data-view-panel="table"]');
  const cardsPanel = root.querySelector<HTMLElement>('[data-view-panel="cards"]');
  const viewButtons = root.querySelectorAll<HTMLButtonElement>('[data-view-button]');
  const sortButtons = root.querySelectorAll<HTMLButtonElement>('[data-sort]');
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-item]'));
  const total = readNumber(root, 'data-total', 0);

  const state: CatalogState = {
    query: '',
    category: '',
    status: '',
    language: '',
    sortKey: DEFAULT_SORT_KEY,
    sortDir: DEFAULT_SORT_DIR,
    view: 'table',
  };

  // Sort state last applied to the DOM; reordering is skipped when unchanged.
  let renderedSortKey: SortKey | null = null;
  let renderedSortDir: SortDir | null = null;

  /** Mirror the state into the URL; defaults and empty values are omitted. */
  const writeUrl = (): void => {
    if (typeof window.history.replaceState !== 'function') return;
    const params = new URLSearchParams(window.location.search);
    const write = (key: string, value: string, isDefault: boolean): void => {
      if (value === '' || isDefault) params.delete(key);
      else params.set(key, value);
    };
    write('q', state.query, false);
    write('cat', state.category, false);
    write('status', state.status, false);
    write('lang', state.language, false);
    write('sort', state.sortKey, state.sortKey === DEFAULT_SORT_KEY);
    write('dir', state.sortDir, state.sortDir === DEFAULT_SORT_DIR);
    write('view', state.view, state.view === 'table');
    const search = params.toString();
    const url =
      window.location.pathname + (search === '' ? '' : `?${search}`) + window.location.hash;
    window.history.replaceState(window.history.state, '', url);
  };

  /** Re-derive everything (controls, items, URL) from the current state. */
  const apply = (): void => {
    const { query, category, status, language, sortKey, sortDir, view } = state;
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((token) => token !== '');
    const languageToken = language.trim().toLowerCase();
    const filtersActive = tokens.length > 0 || category !== '' || status !== '' || language !== '';

    // Reflect state into the toolbar controls (skip no-op writes).
    if (searchInput.value !== query) searchInput.value = query;
    if (categorySelect !== null && categorySelect.value !== category) {
      categorySelect.value = category;
    }
    if (statusSelect !== null && statusSelect.value !== status) {
      statusSelect.value = status;
    }
    if (languageSelect !== null && languageSelect.value !== language) {
      languageSelect.value = language;
    }
    if (sortSelect !== null && sortSelect.value !== sortKey) sortSelect.value = sortKey;

    // View mode: pressed states on the toggle buttons, panel visibility.
    for (const button of viewButtons) {
      const mode = button.getAttribute('data-view-button');
      button.setAttribute('aria-pressed', String(mode === view));
    }
    tablePanel?.toggleAttribute('hidden', view !== 'table');
    cardsPanel?.toggleAttribute('hidden', view !== 'cards');

    // Filter items in both panels — rows and cards share the same result.
    for (const item of items) {
      const matches = matchesItem(item, tokens, category, status, languageToken);
      item.toggleAttribute('hidden', !matches);
    }

    // Count visible items; the table panel mirrors the cards panel, so count there.
    const countPanel = tablePanel ?? cardsPanel;
    const visible =
      countPanel === null ? 0 : countPanel.querySelectorAll('[data-item]:not([hidden])').length;
    const plural = (count: number): string => (count === 1 ? 'project' : 'projects');
    if (countLabel !== null) {
      countLabel.textContent = filtersActive
        ? `${visible} of ${total} ${plural(total)} shown`
        : `${total} ${plural(total)} tracked`;
    }

    // Empty-state panel and reset affordance.
    noResults?.toggleAttribute('hidden', !(total > 0 && visible === 0));
    resetButton?.toggleAttribute('hidden', !filtersActive);

    // Sort UI: column headers (data-dir drives the icons, aria-sort the a11y
    // state) and the standalone direction button.
    for (const button of sortButtons) {
      const header = button.closest('th');
      if (button.getAttribute('data-sort') === sortKey) {
        button.setAttribute('data-dir', sortDir);
        header?.setAttribute('aria-sort', sortDir === 'asc' ? 'ascending' : 'descending');
      } else {
        button.removeAttribute('data-dir');
        header?.removeAttribute('aria-sort');
      }
    }
    sortDirButton?.setAttribute('data-dir', sortDir);
    sortDirButton?.setAttribute('aria-label', `Sort direction: ${sortDir}`);

    // Reorder the DOM only when the sort actually changed.
    if (sortKey !== renderedSortKey || sortDir !== renderedSortDir) {
      const compare = makeComparator(sortKey, sortDir);
      reorderPanel(tablePanel, compare);
      reorderPanel(cardsPanel, compare);
      renderedSortKey = sortKey;
      renderedSortDir = sortDir;
    }

    writeUrl();
  };

  /** Read q/cat/status/lang/sort/dir/view from the page URL into the state. */
  const readUrlState = (): void => {
    const params = new URLSearchParams(window.location.search);
    state.query = params.get('q') ?? '';
    state.category = params.get('cat') ?? '';
    state.status = params.get('status') ?? '';
    state.language = params.get('lang') ?? '';
    const sortParam = params.get('sort');
    state.sortKey = isSortKey(sortParam) ? sortParam : DEFAULT_SORT_KEY;
    state.sortDir = params.get('dir') === 'desc' ? 'desc' : DEFAULT_SORT_DIR;
    state.view = params.get('view') === 'cards' ? 'cards' : 'table';
  };

  /** Full reset: search, filters and sort back to defaults (view is kept). */
  const resetAll = (): void => {
    state.query = '';
    state.category = '';
    state.status = '';
    state.language = '';
    state.sortKey = DEFAULT_SORT_KEY;
    state.sortDir = DEFAULT_SORT_DIR;
    apply();
  };

  // --- Event wiring --------------------------------------------------------

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    apply();
  });

  if (categorySelect !== null) {
    categorySelect.addEventListener('change', () => {
      state.category = categorySelect.value;
      apply();
    });
  }

  if (statusSelect !== null) {
    statusSelect.addEventListener('change', () => {
      state.status = statusSelect.value;
      apply();
    });
  }

  if (languageSelect !== null) {
    languageSelect.addEventListener('change', () => {
      state.language = languageSelect.value;
      apply();
    });
  }

  if (sortSelect !== null) {
    sortSelect.addEventListener('change', () => {
      const value = sortSelect.value;
      state.sortKey = isSortKey(value) ? value : DEFAULT_SORT_KEY;
      apply();
    });
  }

  // Column header: same key toggles direction, a new key sorts ascending.
  for (const button of sortButtons) {
    button.addEventListener('click', () => {
      const key = button.getAttribute('data-sort');
      if (!isSortKey(key)) return;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = 'asc';
      }
      apply();
    });
  }

  sortDirButton?.addEventListener('click', () => {
    state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
    apply();
  });

  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      const mode = button.getAttribute('data-view-button');
      if (mode !== 'table' && mode !== 'cards') return;
      state.view = mode;
      apply();
    });
  }

  resetButton?.addEventListener('click', resetAll);
  resetFiltersButton?.addEventListener('click', resetAll);

  // "/" focuses the search from anywhere; Escape clears it while focused.
  document.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  });

  searchInput.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    state.query = '';
    apply(); // apply() clears the input value; focus stays on the input.
  });

  // Back/forward navigation: re-read the URL and re-apply.
  window.addEventListener('popstate', () => {
    readUrlState();
    apply();
  });

  // Initial paint: URL params win over the server-rendered defaults.
  readUrlState();
  apply();
};

init();
