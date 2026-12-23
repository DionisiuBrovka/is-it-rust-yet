# Contributing

Thanks for wanting to grow the catalog. Everything on this site is data: one
YAML file per project. There is no CMS to learn and no build pipeline to
reverse-engineer — just YAML with opinions.

## Development environment

Prerequisites:

- **Node.js >= 22.12** (see `engines` in `package.json`)
- **pnpm** — the repo pins a pnpm version via `packageManager`; `corepack enable`
  is the easiest way to get it

Setup:

```sh
pnpm install
pnpm dev
```

Commands:

| Command               | What it does                                                 |
| --------------------- | ------------------------------------------------------------ |
| `pnpm dev`            | Dev server with hot reload (YAML edits re-sync the catalog)  |
| `pnpm build`          | Production build into `dist/`                                |
| `pnpm preview`        | Serve the production build locally                           |
| `pnpm lint`           | ESLint                                                       |
| `pnpm format`         | Prettier (write)                                             |
| `pnpm typecheck`      | `astro check` (TypeScript strict mode)                       |
| `pnpm test`           | Vitest run                                                   |
| `pnpm check`          | lint + format:check + typecheck + test — must pass before PR |
| `pnpm build:fixtures` | Build with `IRY_FIXTURES=1` (loads the test fixtures)        |

## Data model

One file per original project: `src/content/projects/<id>.yaml`, where `<id>` is
the kebab-case file name.

Rules:

- The file name **is** the entry id and must match `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
  If you set an `id` field, it must equal the file name — the loader fails the
  build otherwise.
- A project can have **multiple independent Rust implementations** in
  `alternatives[]` (official rewrite, community alternative, compatible
  reimplementation, partial migration). Don't collapse them into one entry.
- Statuses describe the **original project**; each alternative carries its own
  status, implementation type, and compatibility.

### Fields

| Field          | Required | Type / default          | Description                                              |
| -------------- | -------- | ----------------------- | -------------------------------------------------------- |
| `id`           | no       | string (from filename)  | Kebab-case slug; must match the file name.               |
| `name`         | yes      | string                  | Display name of the original project.                    |
| `description`  | yes      | string                  | One or two sentences about the original project.         |
| `category`     | yes      | enum                    | One of the 15 categories listed below.                   |
| `languages`    | yes      | string[] (min 1)        | Original languages, e.g. `[C, C++]`.                     |
| `website`      | no       | URL                     | Project homepage.                                        |
| `repository`   | no       | URL                     | Source repository.                                       |
| `license`      | no       | string                  | e.g. `MIT`, `Apache-2.0`, `GPL-2.0-only`.                |
| `status`       | yes      | enum                    | See status definitions below.                            |
| `alternatives` | no       | object[] (default `[]`) | Rust implementations; see alternative fields below.      |
| `tags`         | no       | string[] (default `[]`) | Free-form search keywords.                               |
| `sources`      | no       | object[] (default `[]`) | Evidence: `{ label, url }` entries. Strongly encouraged. |
| `updatedAt`    | yes      | date (`YYYY-MM-DD`)     | Last data review (coerced to a `Date`).                  |

**Categories** (15): `operating-systems`, `system-utilities`, `cli-tools`,
`development-tools`, `databases`, `networking`, `web`, `browsers`,
`desktop-applications`, `multimedia`, `games`, `security`, `infrastructure`,
`libraries`, `other`.

### Alternative fields

| Field                | Required | Type         | Description                                    |
| -------------------- | -------- | ------------ | ---------------------------------------------- |
| `name`               | yes      | string       | Name of the Rust implementation.               |
| `description`        | yes      | string       | What it is and how it relates to the original. |
| `repository`         | no       | URL          | Repository.                                    |
| `website`            | no       | URL          | Homepage.                                      |
| `license`            | no       | string       | License identifier.                            |
| `status`             | yes      | enum         | Same status enum as the project.               |
| `implementationType` | yes      | enum         | See implementation types below.                |
| `compatibility`      | yes      | enum         | See compatibility levels below.                |
| `stars`              | no       | integer >= 0 | GitHub stars snapshot, updated at build time.  |

### Status definitions

| Status        | Definition                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| `rewritten`   | The project (or a mainstream replacement) has been fully rewritten in Rust and is widely used.              |
| `in-progress` | An official or widely-used rewrite is actively under development (recent commits/announcements).            |
| `partial`     | Only parts of the project (components/subsystems) are in Rust, or a replacement covers a meaningful subset. |
| `not-yet`     | No significant Rust effort exists; at best it is discussed.                                                 |
| `abandoned`   | A rewrite effort or replacement is dead or unmaintained.                                                    |

### Implementation types

| Type               | Definition                                               |
| ------------------ | -------------------------------------------------------- |
| `official`         | Rewrite by the original project's maintainers.           |
| `independent`      | Community project, unaffiliated with the original.       |
| `reimplementation` | Aims to be a compatible (drop-in) replacement.           |
| `migration`        | The original project partially migrating pieces to Rust. |

### Compatibility levels

Worst to best: `none` (shares a name or idea only), `low` (inspired by the
original but diverged), `partial` (covers a meaningful subset), `high` (covers
most real-world workflows), `drop-in` (designed as a replacement).

## Sources & evidence

- Official documentation, release notes, announcements, or repositories only.
- No rumors, no "they are planning to" blog posts, no SEO spam.
- One source per claim where possible.
- Every `sources[]` entry needs a `label` and a `url`.
- `updatedAt` must reflect the last time you actually **reviewed** the entry's
  data — not the day you happened to type the file.

## YAML style

- 2-space indentation.
- Quote strings where helpful (especially values containing `:` or starting
  with special characters).
- Dates as ISO `YYYY-MM-DD`.
- Keep descriptions on a single line where reasonable; the site wraps them.

## Testing

- Test fixtures live in `tests/fixtures/projects` and must use **synthetic
  data only** (ExampleDB & friends). Never invent real-world stats.
- Fixtures load only when `IRY_FIXTURES=1` is set; `pnpm build` (production)
  skips them entirely, so they can never leak into a production build.
- Unit tests live in `tests/unit` (Vitest) and cover the schema, the catalog
  logic (filtering, sorting, facets, stats) and the fixtures themselves.
- `pnpm check` must pass before you open a PR.

## Pull request checklist

- [ ] YAML is valid and `pnpm build` succeeds
- [ ] Every claim has a source (official docs / release notes / announcements / repos)
- [ ] Status is justified by the cited evidence
- [ ] No real-world stats invented in fixtures or examples
- [ ] `pnpm lint`, `pnpm format`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass
- [ ] One project per PR when possible

## Code style

ESLint and Prettier configs live in the repo (`eslint.config.mjs`,
`.prettierrc.json`). Run `pnpm lint` and `pnpm format` before committing; CI
checks both.
