/** Formats GitHub star counts: 942 → "942", 1234 → "1.2k", 25400 → "25k". */
export function formatStars(stars: number | null | undefined): string {
  if (stars === null || stars === undefined) return '—';
  if (stars < 1000) return String(stars);
  if (stars < 10_000) return `${(stars / 1000).toFixed(1)}k`;
  return `${Math.round(stars / 1000)}k`;
}

/** ISO date (YYYY-MM-DD) for compact display. */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
