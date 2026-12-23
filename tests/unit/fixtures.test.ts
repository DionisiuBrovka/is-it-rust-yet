import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { describe, expect, it } from 'vitest';
import { projectSchema } from '../../src/lib/schema';

const fixturesDir = fileURLToPath(new URL('../fixtures/projects/', import.meta.url));

const files = readdirSync(fixturesDir)
  .filter((file) => /\.(ya?ml)$/.test(file))
  .sort();

describe('test fixtures', () => {
  it('directory contains fixture files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    it(`${file} validates against the project schema`, () => {
      const raw = readFileSync(path.join(fixturesDir, file), 'utf8');
      const data: unknown = YAML.parse(raw);
      const result = projectSchema.safeParse(data);

      expect(result.success, JSON.stringify(result.error?.issues ?? [], null, 2)).toBe(true);

      // Mirror the loader's id/filename consistency rule.
      const id = file.replace(/\.(ya?ml)$/, '');
      if (result.success && typeof result.data.id === 'string') {
        expect(result.data.id).toBe(id);
      }
    });
  }
});
