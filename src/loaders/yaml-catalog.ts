import path from 'node:path';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import type { Loader } from 'astro/loaders';

const YAML_FILE = /\.(ya?ml)$/;

export interface YamlCatalogLoaderOptions {
  /** Directory with YAML entries, relative to the project root. */
  base: string;
  /**
   * Optional environment variable gate. When set, entries are only loaded if
   * the variable equals "1" — used to keep test fixtures out of production
   * builds.
   */
  gate?: string;
}

/**
 * Loads a collection of plain YAML files (one file = one entry).
 *
 * Entry ids are derived from the file name. If an entry carries an `id`
 * field, it must match the file name, otherwise the build fails with a clear
 * message. In dev mode, edits to YAML files re-sync the collection.
 */
export function yamlCatalogLoader(options: YamlCatalogLoaderOptions): Loader {
  return {
    name: 'yaml-catalog-loader',
    async load({ config, store, parseData, generateDigest, logger, watcher }) {
      const root = fileURLToPath(config.root);
      const dir = fileURLToPath(new URL(options.base, config.root));

      const sync = async (): Promise<void> => {
        store.clear();

        if (options.gate && process.env[options.gate] !== '1') {
          logger.info(
            `Catalog loader: skipping ${options.base} (${options.gate} is not set to "1").`,
          );
          return;
        }

        let files: string[];
        try {
          files = (await readdir(dir)).filter((file) => YAML_FILE.test(file)).sort();
        } catch {
          logger.warn(`Catalog loader: ${options.base} does not exist; collection is empty.`);
          return;
        }

        for (const file of files) {
          const id = file.replace(YAML_FILE, '');
          const filePath = path.join(dir, file);
          const raw = await readFile(filePath, 'utf8');

          let data: unknown;
          try {
            data = YAML.parse(raw);
          } catch (error) {
            throw new Error(`Invalid YAML in ${options.base}/${file}`, { cause: error });
          }

          if (typeof data !== 'object' || data === null || Array.isArray(data)) {
            throw new Error(`${options.base}/${file} must be a YAML mapping.`);
          }

          const record = data as Record<string, unknown>;
          if (typeof record.id === 'string' && record.id !== id) {
            throw new Error(
              `${options.base}/${file}: "id: ${record.id}" does not match the file name "${id}".`,
            );
          }

          const parsed = await parseData({ id, data: record });
          store.set({
            id,
            data: parsed,
            digest: generateDigest(parsed),
            filePath: path.relative(root, filePath),
          });
        }

        logger.info(`Catalog loader: loaded ${files.length} project(s) from ${options.base}.`);
      };

      await sync();

      if (watcher) {
        watcher.on('change', (changedPath: string) => {
          if (YAML_FILE.test(changedPath)) {
            void sync().catch((error: unknown) => logger.error(String(error)));
          }
        });
      }
    },
  };
}
