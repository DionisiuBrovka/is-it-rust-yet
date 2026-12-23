# Catalog entries

This directory **is** the catalog: one YAML file per original project.
Adding a file here adds a project to the site — no code changes required.

- File name = entry id (kebab-case, e.g. `example-db.yaml`).
- An optional `id` field inside the file must match the file name.
- See `CONTRIBUTING.md` for the full data model, status criteria and
  source requirements.

Production builds read only this directory. Test fixtures live in
`tests/fixtures/projects/` and are loaded only when `IRY_FIXTURES=1`.
