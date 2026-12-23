import type { Status } from './schema';

export interface CatalogStats {
  total: number;
  rewritten: number;
  inProgress: number;
  partial: number;
  notYet: number;
  abandoned: number;
}

/** Counts projects per status. Returns zeros for an empty catalog. */
export function computeStats(items: ReadonlyArray<{ status: Status }>): CatalogStats {
  const stats: CatalogStats = {
    total: items.length,
    rewritten: 0,
    inProgress: 0,
    partial: 0,
    notYet: 0,
    abandoned: 0,
  };

  for (const item of items) {
    switch (item.status) {
      case 'rewritten':
        stats.rewritten += 1;
        break;
      case 'in-progress':
        stats.inProgress += 1;
        break;
      case 'partial':
        stats.partial += 1;
        break;
      case 'not-yet':
        stats.notYet += 1;
        break;
      case 'abandoned':
        stats.abandoned += 1;
        break;
    }
  }

  return stats;
}
