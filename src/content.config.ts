import { defineCollection } from 'astro:content';
import { yamlCatalogLoader } from './loaders/yaml-catalog';
import { projectSchema } from './lib/schema';

/** The production catalog: one YAML file per original project. */
const projects = defineCollection({
  loader: yamlCatalogLoader({ base: './src/content/projects' }),
  schema: projectSchema,
});

/**
 * Test-only fixtures used to exercise the catalog UI and build pipeline.
 * Entries load only when IRY_FIXTURES=1, so they can never leak into a
 * production build. See CONTRIBUTING.md.
 */
const fixtureProjects = defineCollection({
  loader: yamlCatalogLoader({ base: './tests/fixtures/projects', gate: 'IRY_FIXTURES' }),
  schema: projectSchema,
});

export const collections = { projects, fixtureProjects };
