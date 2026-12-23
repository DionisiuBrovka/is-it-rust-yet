/**
 * Theme toggle controller.
 *
 * Wires the [data-theme-toggle] button in the site header to flip the
 * <html data-theme> attribute between 'dark' and 'light', persists the choice
 * under the 'iry-theme' localStorage key, and keeps the browser chrome colour
 * in sync via <meta id="theme-color-meta">. The initial theme is established
 * before first paint by the inline script in Base.astro, so this module only
 * handles subsequent toggles — no system-preference listening, and no
 * transition logic (CSS owns both).
 */

const STORAGE_KEY = 'iry-theme';

/** Browser-chrome colours per theme (mirrors the --canvas tokens in global.css). */
const THEME_COLORS = { dark: '#0e1012', light: '#f2f3f5' } as const;

type Theme = keyof typeof THEME_COLORS;

/** Apply a theme: data-theme on <html>, localStorage, and the theme-color meta. */
const setTheme = (theme: Theme): void => {
  document.documentElement.dataset.theme = theme;

  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* Storage unavailable (private browsing, blocked cookies): the theme
       still applies for this page load. */
  }

  const meta = document.getElementById('theme-color-meta');
  if (meta !== null) {
    meta.setAttribute('content', THEME_COLORS[theme]);
  }
};

export const init = (): void => {
  const toggles = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      // Anything other than an explicit 'light' falls back to the dark default.
      const isLight = document.documentElement.dataset.theme === 'light';
      setTheme(isLight ? 'dark' : 'light');
    });
  }
};

init();
