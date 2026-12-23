import { z } from 'astro/zod';

/**
 * Data model for the catalog.
 *
 * One YAML file per original project (stored in `src/content/projects/`).
 * A project can have several independent Rust implementations, described in
 * `alternatives[]`. Adding a new category only requires extending the enums
 * below (and the label maps in `src/lib/constants.ts`).
 */

export const statusSchema = z.enum(['rewritten', 'in-progress', 'partial', 'not-yet', 'abandoned']);
export type Status = z.infer<typeof statusSchema>;

export const categorySchema = z.enum([
  'operating-systems',
  'system-utilities',
  'cli-tools',
  'development-tools',
  'databases',
  'networking',
  'web',
  'browsers',
  'desktop-applications',
  'multimedia',
  'games',
  'security',
  'infrastructure',
  'libraries',
  'other',
]);
export type Category = z.infer<typeof categorySchema>;

/**
 * How a Rust implementation relates to the original project:
 * - `official`: rewrite by the original project's maintainers.
 * - `independent`: community project, not affiliated with the original.
 * - `reimplementation`: aims to be a compatible (drop-in) replacement.
 * - `migration`: the original project partially migrating pieces to Rust.
 */
export const implementationTypeSchema = z.enum([
  'official',
  'independent',
  'reimplementation',
  'migration',
]);
export type ImplementationType = z.infer<typeof implementationTypeSchema>;

/** How compatible an implementation is with the original, worst → best. */
export const compatibilitySchema = z.enum(['none', 'low', 'partial', 'high', 'drop-in']);
export type Compatibility = z.infer<typeof compatibilitySchema>;

export const sourceSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
});
export type Source = z.infer<typeof sourceSchema>;

export const alternativeSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  repository: z.url().optional(),
  website: z.url().optional(),
  license: z.string().min(1).optional(),
  status: statusSchema,
  implementationType: implementationTypeSchema,
  compatibility: compatibilitySchema,
  /** GitHub stars snapshot, updated at build time (never fetched client-side). */
  stars: z.number().int().nonnegative().optional(),
});
export type Alternative = z.infer<typeof alternativeSchema>;

export const projectSchema = z.object({
  /** Optional; when present it must match the file name (enforced by the loader). */
  id: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id must be kebab-case and match the file name')
    .optional(),
  name: z.string().min(1),
  description: z.string().min(1),
  category: categorySchema,
  /** Original languages of the project, e.g. ["C", "C++"]. */
  languages: z.array(z.string().min(1)).min(1, 'list at least one original language'),
  website: z.url().optional(),
  repository: z.url().optional(),
  license: z.string().min(1).optional(),
  status: statusSchema,
  alternatives: z.array(alternativeSchema).default([]),
  tags: z.array(z.string().min(1)).default([]),
  /** Evidence backing the entry: release notes, announcements, repos, docs. */
  sources: z.array(sourceSchema).default([]),
  updatedAt: z.coerce.date(),
});
export type Project = z.infer<typeof projectSchema>;
