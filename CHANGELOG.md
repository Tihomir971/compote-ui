# Changelog

Breaking changes are listed first in each release, with how to migrate. While the package is on
`0.x`, a breaking change bumps the minor version (`0.89` → `0.90.0`), never only the patch.

## 0.90.0

### Breaking

- **`Popover.Trigger` is now styled as a `Button`** (default `variant="default"`), like
  `Menu.Trigger` and `Drawer.Trigger`. A trigger that only passed its own `class` now also gets the
  button styles.
  - Button look → pass `variant` / `size` (same values as `Button`):

    ```svelte
    <!-- before -->
    <Popover.Trigger class={button({ variant: 'outline', size: 'sm' })}>Filters</Popover.Trigger>
    <!-- after -->
    <Popover.Trigger variant="outline" size="sm">Filters</Popover.Trigger>
    ```

  - Fully custom look → render your own element with `asChild`; `class` is passed through
    untouched:

    ```svelte
    <Popover.Trigger class="underline decoration-dotted">
    	{#snippet asChild(props)}
    		<button {...props()}>$12.40</button>
    	{/snippet}
    </Popover.Trigger>
    ```

  - Don't nest a `<Button>` inside `Popover.Trigger` — that renders a button inside a button.
  - Types now enforce one of the two forms: `children` (with optional `variant` / `size`) or
    `asChild` (without them).

  Find the call sites to update:

  ```powershell
  git grep -n "Popover\.Trigger" -- "*.svelte"
  ```

- **`svelte` peer dependency raised to `^5.29.0`**, the minimum `@ark-ui/svelte` 5.25 requires.

### Changed

- `@ark-ui/svelte` upgraded to `^5.25.2`.
- `Popover.Content` links a rendered `Popover.Title` / `Popover.Description` through Ark itself;
  an explicit `aria-label` on the content still takes precedence over the title.
- `Combobox` forwards `loading` to Ark: the list gets `aria-busy` and screen readers hear a loading /
  result-count announcement. While loading, stale options can no longer be highlighted or picked by
  keyboard; the current selection is kept.

### Fixed (via Ark 5.25)

- Helper and error text of `Field` is now announced for `Select`, `Combobox` and `TagsInput`.
- `Field.Root readOnly` now makes `FileUpload` read-only.
- Context menus open at the pointer on first open without the previous reposition workaround.
- Highlighting an item in `Select` / `Combobox` / `Listbox` / `Menu` no longer scrolls the page.
