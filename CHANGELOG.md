# Changelog

Breaking changes are listed first in each release, with how to migrate. While the package is on
`0.x`, a breaking change bumps the minor version (`0.89` → `0.90.0`), never only the patch.

## 0.97.2

### Fixed

- **`helperText` and `errorText` on `Field.Root` are styled like `Field.HelperText` and
  `Field.ErrorText`.** They took the font size and color of the page.

## 0.97.1

### Fixed

- **PhoneInput no longer takes over the text of an input it replaces** (a field that switches its
  input by type), which left the number unformatted and changed `value` without an edit.

## 0.97.0

### Breaking

- **PhoneInput is a single input, without a country picker**, and `svelte-tel-input` is no longer a
  dependency. A number typed without a calling code is one of `defaultCountry`, which now defaults
  to `'RS'`; other countries are typed with `+` or `00`.

  ```svelte
  <!-- before -->
  <PhoneInput bind:value bind:country defaultCountry="RS" initialFormat="national" />
  <!-- after -->
  <PhoneInput bind:value />
  ```

- **Removed props:** `country`, `initialFormat`, `placeholderFormat`, `options`,
  `validationError`, `detailedValue`, `countryLabel`, `searchPlaceholder`, `noResultsText`,
  `onValidityChange`, `onCountryChange`, `onLoad`. For the country of a number use
  `parseAndFormatPhone` from `compote-ui/phone`.

  ```svelte
  <!-- after -->
  <script>
  	import { parseAndFormatPhone } from 'compote-ui/phone';
  	const country = $derived(parseAndFormatPhone(value).country);
  </script>

  <!-- before -->
  <PhoneInput bind:value bind:country />
  <PhoneInput bind:value />
  ```

- **`value` of an invalid number is the typed text**, not a partial E.164 number. Check it before
  saving it.

  ```ts
  // before: typing 06412 gave '+38106412'
  // after: it gives '06412'
  const phone = parseAndFormatPhone(value);
  if (!phone.valid) return;
  ```

- **`onValueChange` receives a `ParsedPhone`** as its second argument.

  ```svelte
  <!-- before -->
  <PhoneInput onValueChange={(value, detail) => detail?.countryCode} />
  <!-- after -->
  <PhoneInput onValueChange={(value, parsed) => parsed.country} />
  ```

- **A form is not submitted with an invalid number the user typed.** Set the browser's message with
  `invalidMessage`.

  ```svelte
  <!-- before: submitted -->
  <PhoneInput name="phone" />
  <!-- after: blocked while invalid -->
  <PhoneInput name="phone" invalidMessage="Unesite ispravan broj telefona" />
  ```

Find usages with `git grep -n "PhoneInput" -- "*.svelte"`.

### Added

- `compote-ui/phone`: `parseAndFormatPhone`, usable on the server.

## 0.96.0

### Breaking

- **PhoneInput: `helperText` and `errorText` are gone** and it no longer renders its own `Field`.
  Wrap it in `Field.Root`, as the other inputs.

  ```svelte
  <!-- before -->
  <PhoneInput label="Phone" errorText={error} />
  <!-- after -->
  <Field.Root errorText={error}>
  	<Field.Label>Phone</Field.Label>
  	<PhoneInput />
  </Field.Root>
  ```

## 0.95.0

### Breaking

- **PhoneInput: `initialFormat="national"` shows the trunk prefix**, keeps it while typing, and
  `onValueChange` / `value` change only when the user edits the field. A number of another country
  than `defaultCountry` (or the selected country) stays international.

  ```svelte
  <!-- value="+381641234567" showed 64 1234567, and now shows 064 1234567 -->
  <PhoneInput bind:value initialFormat="national" />
  ```

- **PhoneInput: `name` submits the E.164 value** from a hidden input, not the formatted text.

  ```svelte
  <!-- Submitted "+381 64 1234567", now "+381641234567" -->
  <PhoneInput name="phone" bind:value />
  ```

- **PhoneInput inside your own `Field.Root`** takes that field's id, required and invalid state.

Find usages with `git grep -n "PhoneInput" -- "*.svelte"`.

### Added

- **PhoneInput:** `defaultCountry` (flag while empty), `helperText`, `errorText`, `id`,
  `defaultValue`, and the UI texts `countryLabel`, `searchPlaceholder`, `noResultsText`.
- `libphonenumber-js` is now a direct dependency (it already came with `svelte-tel-input`).

### Fixed

- **PhoneInput shows the flag of a stored number in the server render**, and a valid one is no
  longer marked invalid before hydration.
- **PhoneInput keeps value and display together after a form reset.**

## Unreleased

### Breaking

- **ImageCropper, ImageCropDialog and ImageUpload start without a crop selection.**
  Even with a preset ratio, choose Free or a ratio to activate the frame.
  `getProcessedImage` processes the whole image until then.

  ```svelte
  <!-- Before, the square frame appeared immediately. -->
  <ImageCropper {src} aspectRatio={1} />
  <!-- Now, choose 1:1 in the toolbar to show the square frame. -->
  <ImageCropper {src} />
  ```

  Find usages with `git grep -n -E "ImageCropper|ImageCropDialog|ImageUpload" -- "*.svelte"`.

### Added

- **Data table: number filters can include cells without a value.** When a `number`, `currency` or
  `percent` column has empty cells, its filter shows an "(empty)" checkbox with their count. Ticked
  with a range it adds those rows; ticked alone it shows only them. The filter value is then
  `[min, max, true]`; without the tick it stays `[min, max]`.

### Changed

- **Data table: From and To in number filters sit side by side when there is room**, and stack
  otherwise. From the `sm` breakpoint up, the Filters popover and the header popup of number
  columns are wider so both fit.

### Fixed

- **Data table: stacked From and To inputs in number filters now line up on the left.**

## 0.92.0

### Breaking

- **The optional peer `write-excel-file` now needs `^4.1.13` (was `^4.1.0`).** 4.1.13 moved its
  serial-date day zero from 1899-12-30 to 1899-12-31, and `xlsxExporter` /
  `exportRowsToXlsxBlob` now write time-only cells for that. With an older version a `time`
  column was written a day late (09:30 as `1.3958` instead of `0.3958`), so it showed the right
  time but calculated and compared wrong. Apps that use `compote-ui/data-table/xlsx` must update
  the package.

  ```jsonc
  // before
  "write-excel-file": "^4.1.1"
  // after
  "write-excel-file": "^4.1.13"
  ```

  Find out whether the app depends on it:

  ```powershell
  git grep -n "write-excel-file" -- "package.json" "*.svelte" "*.ts"
  ```

- **`ImageCropDialog` has a single Save button; Rotate, Trim and Crop are edits inside the
  cropper.** `ImageCropper` is reorganised into an image bar (size, Rotate left/right, Trim edges,
  Undo) and a selection bar under the preview (aspect ratios, selection size, **Crop to
  selection**). Every edit replaces the preview in place, losslessly, and can be undone. Trim now
  removes white/transparent edges from the **whole** image (it no longer uses the selection).
  The Rotate buttons now rotate the pixels instead of changing Ark's preview-only `rotation`
  (which `getProcessedImage` never applied), so a bound `rotation` no longer changes when they
  are pressed. The dialog's **Save** returns the current image, resized and encoded with
  `processOptions`, and the footer shows the resulting size and format. The "Skip Crop" /
  "Crop & Save" buttons are gone, so `showSkipCrop` and `skipLabel` are removed, `confirmLabel`
  defaults to `'Save'`, and the default title/description changed. Saving without pressing Crop
  now returns the whole image, not the selected region.

  ```svelte
  <!-- before -->
  <ImageCropDialog {imageSrc} showSkipCrop={false} confirmLabel="Crop & Save" skipLabel="Skip" />
  <!-- after -->
  <ImageCropDialog {imageSrc} confirmLabel="Save" />
  ```

  Find the call sites to update:

  ```powershell
  git grep -n -E "showSkipCrop|skipLabel|ImageCropDialog|ImageCropper" -- "*.svelte"
  ```

### Added

- `ImageCropper`: bindable `imageSize` (natural size of the current image), an Undo stack, a
  "Zoomed N%" badge with Reset while the preview is zoomed, bindable read-only `busy` (an edit is
  running or a new image is loading) and `disabled` to lock the edit buttons.
- `rotateImage(src, 'cw' | 'ccw', opts?)` and `fitWithin(width, height, maxWidth?, maxHeight?)`
  utilities.

### Fixed

- `ImageCropDialog` saved from the original image after an edit, so a crop selection taken on the
  edited image was applied to the wrong pixels.
- The cropper's selection is re-centred when the image changes shape (after an edit or a new
  `src`), instead of keeping a selection sized for the previous image. Edits stay locked until
  the displayed image has loaded and the selection has been reset; results of an edit that
  finishes after the image was replaced or the cropper was disabled are dropped.
- A failed image load shows "The image could not be loaded" with **Retry** instead of leaving
  the cropper locked.
- `ImageCropper` no longer crashes server rendering (`document is not defined` from Ark's
  `getCropData()`).
- `ImageCropDialog`: dismissing the dialog (Escape, click outside) or replacing `imageSrc` while
  Save is still processing no longer calls `onConfirm` with the stale result afterwards.
- `ImageCropDialog`: Save waits for a running edit; Cancel followed by reopening the same image
  starts from the original instead of the cancelled edit. Edited images (object URLs the cropper
  created) are released when the dialog closes or unmounts; URLs passed in by the caller are
  never revoked.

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
