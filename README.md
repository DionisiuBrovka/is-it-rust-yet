# Is It Rust Yet?

> Tracking humanity's progress towards rewriting everything in Rust.

**Live:** <https://dionisiubrovka.github.io/is-it-rust-yet/>

A static site cataloging software that has been rewritten in Rust, is being
rewritten, or is still waiting for its turn. The catalog is plain YAML data;
the site is a static build over it. No server, no database, no newsletter
popup.

## Features

- **Static SSG** built with Astro 7 — the output is plain HTML in `dist/`.
- **YAML data catalog** — one file per project in `src/content/projects/`.
- **Empty-catalog safe** — the site builds and renders cleanly with zero entries.
- **Dark/light theme** — toggled via a `data-theme` attribute, applied before
  first paint (no flash), persisted in `localStorage`.
- **Accessibility** — semantic landmarks, skip link, WCAG-minded contrast,
  `prefers-reduced-motion` respected.
- **SEO** — meta/OG tags, canonical URLs, sitemap.
- **CI** — lint, typecheck, tests, and builds run on every push and PR.

## Quickstart

Prerequisites: **Node >= 22.12** and **pnpm** (run `corepack enable` once to get
the pinned pnpm version).

```sh
pnpm install
pnpm dev       # dev server at http://localhost:4321
pnpm build     # production build into dist/
pnpm preview   # serve the production build locally
```

## Scripts

| Script                | What it does                                                |
| --------------------- | ----------------------------------------------------------- |
| `pnpm dev`            | Dev server with hot reload (YAML edits re-sync the catalog) |
| `pnpm build`          | Production build into `dist/`                               |
| `pnpm preview`        | Preview the production build                                |
| `pnpm astro`          | Raw Astro CLI                                               |
| `pnpm lint`           | ESLint                                                      |
| `pnpm lint:fix`       | ESLint with automatic fixes                                 |
| `pnpm format`         | Prettier (write)                                            |
| `pnpm format:check`   | Prettier (check only)                                       |
| `pnpm typecheck`      | `astro check` (TypeScript strict mode)                      |
| `pnpm test`           | Vitest run                                                  |
| `pnpm test:watch`     | Vitest watch                                                |
| `pnpm check`          | lint + format:check + typecheck + test                      |
| `pnpm build:fixtures` | Build with `IRY_FIXTURES=1` (loads test fixtures)           |

## Project structure

```
.
├── astro.config.mjs          # site URL, base path, sitemap, Tailwind plugin
├── src/
│   ├── components/           # Header, Footer, Hero, Catalog, badges, stats…
│   ├── content/
│   │   └── projects/         # ← the catalog: one YAML file per project
│   ├── layouts/Base.astro    # shared HTML shell (meta, theme, header/footer)
│   ├── lib/                  # Zod schema, label maps, stats, helpers
│   ├── loaders/              # custom YAML content loader
│   ├── pages/                # index, about, contribute, 404, robots.txt
│   ├── scripts/              # minimal client JS (theme toggle, catalog filters)
│   └── styles/global.css     # design tokens + component classes
├── tests/
│   ├── fixtures/projects/    # synthetic catalog entries (gated, see below)
│   └── unit/                 # Vitest unit tests
└── .github/workflows/ci.yml  # lint/typecheck/tests/builds on push and PR
```

**The data lives in `src/content/projects/`** — one `<id>.yaml` per original
project.

## Adding an entry

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full guide. The short version:
drop a YAML file into `src/content/projects/` and open a PR.

```yaml
# src/content/projects/exampledb.yaml
name: ExampleDB
description: A fictional embedded database.
category: databases
languages: [C]
status: not-yet
updatedAt: 2026-12-23
```

## Note: the catalog ships empty on purpose

The production catalog starts empty — that's the point; the first entry is the
hard part. Synthetic test fixtures live in `tests/fixtures/projects` and are
only loaded when `IRY_FIXTURES=1` is set. They can never leak into production
builds.

## Architecture notes

- **Content collections + custom YAML loader** — `src/loaders/yaml-catalog.ts`
  loads one YAML file per entry; entry ids are derived from the file name and an
  `id` field (when present) must match it. Data is validated with Zod
  (`astro/zod`) via the schema in `src/lib/schema.ts`.
- **Tailwind CSS v4** via `@tailwindcss/vite`; design tokens and component
  classes live in `src/styles/global.css`.
- **Theme** via a `data-theme` attribute on `<html>`, persisted in
  `localStorage` and applied by an inline script before first paint (no flash).
- **Minimal client JS** — only the theme toggle and catalog filtering, written
  as small vanilla scripts. Catalog state (filters, sort) is synced to the URL
  so views are shareable.
- **GitHub stars are build-time snapshots** — `stars` lives in each
  alternative's YAML. A future CI job can refresh them through the GitHub API
  at build time; the browser never makes API calls.

## Deployment

- **GitHub Pages** — set the `SITE_URL` and `SITE_BASE` environment variables
  (for project pages, e.g. `SITE_BASE=/repo-name`). The build outputs to
  `dist/`, and a `404.html` is included so client-side routing never matters.
- **Cloudflare Pages** — build command `pnpm build`, output directory `dist`.
- **CI** — `.github/workflows/ci.yml` runs lint, typecheck, tests, and builds on
  every push and pull request.

## Configuration

- `REPO_URL` in `src/config.ts` — the repository that hosts the site. **Must be
  set before publishing**; it powers the GitHub link in the header and the
  "edit this entry" links on project pages.
- `SITE_URL` / `SITE_BASE` — environment variables read by `astro.config.mjs`
  (canonical URLs and base path, respectively).

## License

MIT — see [LICENSE](./LICENSE).
