# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Compote** is a Svelte UI component library built on top of Ark UI, with additional custom components. It is published to npm via `npm publish`.

## Package Manager

Use **bun** exclusively for development. Do not use npm, pnpm, or yarn to install or run scripts.

```
bun install
bun run <script>
```

## Key Commands

| Purpose         | Command                                    |
| --------------- | ------------------------------------------ |
| Dev server      | `bun run dev`                              |
| Test            | `bun run test`                             |
| Test (watch)    | `bun run test:watch`                       |
| Type-check      | `bun run check`                            |
| Lint            | `bun run lint`                             |
| Format          | `bun run format`                           |
| Build library   | `bun run prepack`                          |
| Build + publish | `npm publish` (runs prepack automatically) |

## Framework & Versions

- **Svelte 5** — runes mode is enabled project-wide (`$state`, `$derived`, `$effect`, `$props`). Do not use the legacy Options API (no `export let`, no `onMount` from svelte, no reactive statements `$:`).
- **SvelteKit 3** — used as the dev harness; the actual output is a library package. There is no `svelte.config.js` any more: options live in `svelte.options.js` and are passed to `sveltekit(...)` in `vite.config.ts`. `$lib` is now `#lib` (package.json `imports`).
- **Ark UI** (`@ark-ui/svelte`) — headless component primitives, listed as a peer dependency. Build on top of these where possible; add custom components when Ark UI doesn't cover the use case.
- **Tailwind CSS 4** — imported via `src/routes/layout.css`; use utility classes directly in components.

## Library Structure

- Components go in `src/lib/` and must be exported from `src/lib/index.ts`.
- The built package outputs to `dist/` (gitignored). Run `bun run build` to generate it.
- `src/routes/` is the dev playground only — not part of the published package.

## Testing

**Vitest 5**, configured under `test.projects` in `vite.config.ts`. There is one project, `server`
(`environment: 'node'`) — no browser and no jsdom.

- `src/**/*.test.ts` — runs in the `server` project.
- `src/**/*.svelte.test.ts` — deliberately **excluded**. That glob is reserved for browser-mode
  component tests (`vitest-browser-svelte` + `@vitest/browser-playwright`, the setup `npx sv add
vitest` generates). Add that second project only if a component grows interaction logic worth
  testing; don't add it to test Ark UI's own machines.

Two things are worth testing here:

1. **Pure logic** — `src/lib/utils/`. Cheap, fast, no DOM. See `src/lib/utils/date.test.ts`.
2. **Render contracts** — what a component actually emits, asserted against the SSR output via
   `render()` from `svelte/server`. No browser needed. This is how the "does this component submit
   the right thing" class of bug gets caught; see `src/lib/components/date-hidden-input.test.ts`.

`expect.requireAssertions` is on, so every test must assert something.

Do not write tests that re-verify Ark UI behavior (popup opening, segment keyboard nav) — that is
covered upstream and is expensive and brittle here.

## Code Style

- **Tabs** for indentation (enforced by Prettier).
- **Single quotes**, no trailing commas, 100-char print width.
- Tailwind classes are auto-sorted by `prettier-plugin-tailwindcss` on format.
- Run `bun run format` to fix formatting; `bun run lint` checks both Prettier and ESLint.

## Theming System

The theme lives in `src/lib/theme.css` (published as `dist/theme.css`).

### CSS variables

Semantic variables (all prefixed `--compote-`) are defined in `:root` and exposed to Tailwind via `@theme inline` (without the prefix, e.g. `--color-ink`, `bg-primary`).

| Variable                     | Tailwind utility             | Purpose                     |
| ---------------------------- | ---------------------------- | --------------------------- |
| `--compote-ink`              | `text-ink`                   | Primary text                |
| `--compote-ink-dim`          | `text-ink-dim`               | Secondary/muted text        |
| `--compote-ink-inverse`      | `text-ink-inverse`           | Text on colored backgrounds |
| `--compote-surface-{1,2,3}`  | `bg-surface-{1,2,3}`         | Surface layers (1=lightest) |
| `--compote-surface-document` | `bg-surface-document`        | Page background             |
| `--compote-well`             | `bg-well`                    | Inset/recessed backgrounds  |
| `--compote-primary`          | `bg-primary`, `text-primary` | Accent color (orange hue)   |
| `--compote-border`           | `border-border`              | Default border color        |
| `--compote-ring`             | `ring-ring`                  | Focus ring color            |

### Dark mode

Uses `light-dark()` CSS function — no `@media` block or duplicate variable declarations needed. `color-scheme: light dark` on `:root` auto-follows system preference. `.dark` / `.light` classes on `<html>` override it.

- Do **not** add a `@media (prefers-color-scheme: dark)` block — use `light-dark(lightVal, darkVal)` inline.
- Status colors (`--compote-primary`, `--compote-danger`, etc.) are the same in both modes — no `light-dark()` needed for them.

### Focus rings and colored-background text

- All focus rings use `ring-ring` (not `ring-primary`) so consumers can restyle via `--compote-ring`.
- Text on primary/colored backgrounds uses `text-ink-inverse` (not `text-white`) so consumers can restyle via `--compote-ink-inverse`.

## After Adding or Modifying a Component

When you add a new component or make significant changes to an existing one:

1. **Add a playground page**
   - Create `src/routes/components/<component-slug>/+page.svelte` that imports and renders the tab content.
   - Add an entry to the `navItems` array in `src/routes/components/nav-items.ts`, keeping entries in alphabetical order.
     The playground uses a vertical sidebar navigation on the left and routed pages on the right.

2. **Cover any submit/render contract with a test** — if the component takes a `name`, emits hidden
   inputs, or transforms a bound value, add an SSR assertion under `src/lib/components/`. Extract
   non-trivial logic into `src/lib/utils/` and unit-test it there.

3. **Update the `skills/` tree** — the package-shipped skill lives at `skills/` in this repo (published to npm alongside `dist/`, discoverable via `@tanstack/intent`). Add or update the relevant reference file under `skills/component-usage/references/` (e.g. `layout-and-display.md`, `forms-and-inputs.md`, `overlays-and-floating-ui.md`) — document the component anatomy, props, and a minimal usage example. If the export map in `skills/component-usage/references/component-export-map.md` doesn't list the new component, add it there too. For data-table changes, update `skills/data-table/` instead. Bump `metadata.library_version` in the touched `SKILL.md` file(s) to match the version being published.

4. **Record breaking changes in `CHANGELOG.md`** — any change that makes existing consumer code
   behave or look different, or stop compiling (a new default style, a removed/renamed prop, a
   stricter type, a raised peer version), goes under a `### Breaking` heading for the release. Each
   entry says what changed, shows a before/after snippet, and gives a search command that runs in PowerShell (`git grep -n "..." -- "*.svelte"`, not `rg`)
   to find the call sites. While on `0.x`, a breaking change bumps the minor version, never only the
   patch. The consuming app is migrated before or together with the upgrade, not after.

## Svelte Component Authoring

- Always use the Svelte MCP server when creating or editing `.svelte` files.
- Components must be compatible with Svelte 5 runes; the `runes: true` compiler option is set globally.
- The rune-mode workaround in `svelte.options.js` (excluding `node_modules`) will be removable in Svelte 6 — do not remove it now.
- The Prettier config's `tailwindStylesheet` points to `./src/routes/layout.css` — do not move that file without updating `.prettierrc`.

<!-- intent-skills:start -->

## Skill Loading

Before editing files for a substantial task with tanstack:

- Run `bunx @tanstack/intent@latest list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `bunx @tanstack/intent@latest load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->
