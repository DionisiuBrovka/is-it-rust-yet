/**
 * Prefixes an internal path with the configured Astro `base` so links keep
 * working on GitHub Pages project sites (e.g. base "/is-it-rust-yet").
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL;
  if (!base || base === '/') return path;
  return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}
