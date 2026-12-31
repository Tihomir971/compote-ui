<script lang="ts">
	import { Select } from '@ark-ui/svelte/select';
	import { useFieldContext } from '@ark-ui/svelte/field';
	import { Portal } from '@ark-ui/svelte/portal';
	import { useFilter } from '@ark-ui/svelte/locale';
	import { onMount, untrack } from 'svelte';
	import { TelInput, countries } from 'svelte-tel-input';
	import type { CountryCode } from 'svelte-tel-input/types';
	import type { PhoneInputProps } from './types';
	import PhoneNumberInput from './phone-number-input.svelte';
	import FieldRoot from '../field/field.svelte';
	import FieldLabel from '../field/field-label.svelte';
	import FieldErrorText from '../field/field-error-text.svelte';
	import FieldHelperText from '../field/field-helper-text.svelte';
	import { detectPhoneCountry, getPhoneError } from '../../utils/phone-input';
	import { createListCollection } from '../../utils/collections';
	import { cn } from 'tailwind-variants';
	import { PhCaretDown, PhCheck } from '#lib/icons';
	import 'svelte-tel-input/styles/flags.css';

	interface CountryItem {
		value: string;
		label: string;
		flagClass: string;
		dialCode: string;
	}

	const countryItems: CountryItem[] = countries.map((c) => ({
		value: c.iso2,
		label: `${c.name} +${c.dialCode}`,
		flagClass: `flag-${c.iso2.toLowerCase()}`,
		dialCode: c.dialCode
	}));
	const baseCollection = createListCollection(countryItems);

	let filterText = $state('');
	const filters = useFilter({ sensitivity: 'base' });
	const collection = $derived(
		filterText
			? baseCollection.filter((label) => filters().contains(label, filterText))
			: baseCollection
	);

	let {
		value = $bindable(''),
		country = $bindable(null),
		valid = $bindable(false),
		validationError = $bindable(null),
		detailedValue = $bindable(null),
		el = $bindable(),
		defaultCountry,
		defaultValue,
		initialFormat = 'international',
		label,
		layout = 'vertical',
		id,
		name,
		helperText,
		errorText,
		countryLabel = 'Country',
		searchPlaceholder = 'Search',
		noResultsText = 'No results found',
		disabled,
		readonly,
		invalid,
		required,
		class: className,
		onValueChange,
		'aria-invalid': ariaInvalid,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: PhoneInputProps = $props();

	const uid = $props.id();
	// Inside a `Field.Root` of the consumer the input belongs to that field, unless it was given
	// messages of its own.
	const context = useFieldContext();
	const outerField = untrack(() => errorText === undefined && helperText === undefined)
		? context
		: undefined;
	const inputId = $derived(id ?? outerField?.()?.ids.control ?? `${uid}-number`);
	const errorId = `${uid}-error`;
	const helperId = `${uid}-help`;

	// Fixed for the component's lifetime: switching would replace the input.
	const ownInput = untrack(() => initialFormat === 'national' || !!defaultCountry);

	// Resolved before anything renders, so that the server's markup already has the flag.
	const initial = untrack(() => {
		const resolved = detectPhoneCountry(value, country) ?? country ?? defaultCountry ?? null;
		if (resolved !== country) country = resolved;
		if (value) {
			validationError = getPhoneError(value, resolved, !!required, restProps.options);
			valid = validationError === null;
		}
		return { value, country: resolved };
	});

	const selectedItem = $derived(countryItems.find((c) => c.value === country));
	const isRequired = $derived(required ?? outerField?.()?.required ?? false);
	const fieldInvalid = $derived(!!errorText || !!outerField?.()?.invalid);
	const showInvalid = $derived(invalid ?? (fieldInvalid || (value.length > 0 && !valid)));
	const hasMessageLine = $derived(errorText !== undefined || helperText !== undefined);
	const describedBy = $derived(
		[
			ariaDescribedby,
			outerField
				? outerField()?.ariaDescribedby
				: errorText && showInvalid
					? errorId
					: !errorText && helperText
						? helperId
						: undefined
		]
			.filter(Boolean)
			.join(' ') || undefined
	);

	const rootClass = $derived(
		layout === 'horizontal'
			? 'flex flex-row items-center justify-between gap-1.5 w-full'
			: 'flex flex-col gap-1.5 w-full max-w-72'
	);

	// The visible input shows the number formatted, so once the page is alive the name moves to
	// a hidden input that holds `value`. Without JavaScript the visible input is what submits.
	let mounted = $state(false);
	let hidden = $state<HTMLInputElement>();
	let numberInput = $state<ReturnType<typeof PhoneNumberInput>>();
	let resets = $state(0);
	onMount(() => {
		mounted = true;
	});

	// A reset empties the visible input behind the component's back.
	$effect(() => {
		const form = el?.form;
		if (!form) return;
		function onReset(event: Event) {
			setTimeout(() => {
				if (event.defaultPrevented) return;
				const next = defaultValue ?? initial.value;
				if (next !== value) value = next;
				country = detectPhoneCountry(next, initial.country) ?? defaultCountry ?? initial.country;
				if (ownInput) numberInput?.redisplay();
				else resets++;
			});
		}
		form.addEventListener('reset', onReset);
		return () => form.removeEventListener('reset', onReset);
	});

	const inputProps = $derived({
		...restProps,
		id: inputId,
		name: mounted ? null : name,
		disabled,
		readonly,
		required: isRequired,
		defaultCountry,
		initialFormat,
		onValueChange: ((next, details) => {
			// At once: a form may read its fields on this same input event.
			if (hidden) hidden.value = next;
			onValueChange?.(next, details);
		}) satisfies PhoneInputProps['onValueChange'],
		'aria-invalid': ariaInvalid ?? (showInvalid && (invalid || fieldInvalid) ? true : undefined),
		'aria-describedby': describedBy,
		class:
			'h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-ink-dim disabled:cursor-not-allowed'
	});
</script>

{#snippet control()}
	<!-- `contents` keeps label, input and message direct children of the root when vertical. -->
	<div class={layout === 'horizontal' ? 'flex w-full min-w-0 flex-col gap-1.5' : 'contents'}>
		<div
			class={cn(
				'flex h-9 w-full items-center rounded-md border bg-surface-1 shadow-sm transition-shadow focus-within:ring-1 focus-within:ring-ring',
				'data-disabled:cursor-not-allowed data-disabled:opacity-50',
				showInvalid && 'border-danger focus-within:ring-danger',
				className
			)}
			data-disabled={disabled ? '' : undefined}
		>
			<Select.Root
				{collection}
				value={country ? [country] : []}
				onValueChange={(details) => {
					const next = (details.items[0]?.value as CountryCode | undefined) ?? null;
					if (ownInput) numberInput?.pick(next);
					else country = next;
				}}
				onOpenChange={(details) => {
					if (!details.open) filterText = '';
				}}
				{disabled}
				readOnly={readonly}
				class="h-9 shrink-0"
				ids={{ hiddenSelect: `${uid}-select`, label: `${uid}-select-label` }}
			>
				<Select.Control class="h-full">
					<Select.Trigger
						aria-label={countryLabel}
						class="flex h-9 cursor-pointer items-center gap-1.5 rounded-l-md border-r px-2.5 text-sm transition-colors outline-none hover:bg-surface-2 active:bg-surface-2 data-disabled:cursor-not-allowed data-disabled:hover:bg-transparent"
					>
						{#if selectedItem}
							<span
								class="flag {selectedItem.flagClass} shrink-0 rounded-xs shadow-[inset_0_0_0_1px_var(--compote-border)]"
							></span>
						{:else}
							<span class="text-ink-dim">{countryLabel}</span>
						{/if}
						<PhCaretDown class="size-3 shrink-0 text-ink-dim" />
					</Select.Trigger>
				</Select.Control>
				<Portal>
					<Select.Positioner>
						<Select.Content
							class="z-200 flex max-h-72 min-w-52 flex-col overflow-hidden rounded-md border bg-surface-document p-1 shadow-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
						>
							<input
								type="text"
								bind:value={filterText}
								placeholder={searchPlaceholder}
								class="mb-1 shrink-0 rounded-sm border bg-surface-1 px-2 py-1 text-sm outline-none focus:ring-1 focus:ring-ring"
								onkeydown={(e) => e.stopPropagation()}
							/>
							<div class="overflow-auto">
								{#each collection.items as item (item.value)}
									<Select.Item
										{item}
										class="relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm text-ink transition-colors select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-surface-1 data-[state=checked]:bg-surface-1"
									>
										<span
											class="flag {item.flagClass} shrink-0 rounded-xs shadow-[inset_0_0_0_1px_var(--compote-border)]"
										></span>
										<Select.ItemText class="flex-1 truncate">{item.label}</Select.ItemText>
										<Select.ItemIndicator class="absolute right-2 flex items-center justify-center">
											<PhCheck class="size-3.5" />
										</Select.ItemIndicator>
									</Select.Item>
								{:else}
									<div class="py-2 text-center text-sm text-ink-dim">{noResultsText}</div>
								{/each}
							</div>
						</Select.Content>
					</Select.Positioner>
				</Portal>
			</Select.Root>
			{#if ownInput}
				<PhoneNumberInput
					bind:this={numberInput}
					bind:value
					bind:country
					bind:valid
					bind:validationError
					bind:detailedValue
					bind:el
					{...inputProps}
				/>
			{:else}
				{#key resets}
					<TelInput
						bind:value
						bind:country
						bind:valid
						bind:validationError
						bind:detailedValue
						bind:el
						{...inputProps}
					/>
				{/key}
			{/if}
		</div>
		{#if name && mounted}
			<input bind:this={hidden} type="hidden" {name} {value} {disabled} form={restProps.form} />
		{/if}
		{#if !outerField}
			{#if errorText}
				<FieldErrorText>{errorText}</FieldErrorText>
			{:else if helperText}
				<FieldHelperText>{helperText}</FieldHelperText>
			{:else if hasMessageLine}
				<div class="h-lh text-xs" aria-hidden="true"></div>
			{/if}
		{/if}
	</div>
{/snippet}

{#if outerField}
	<div class={rootClass}>
		{#if label}
			<label for={inputId} class="text-sm leading-none font-medium">
				{label}
				{#if isRequired}<span class="text-danger">*</span>{/if}
			</label>
		{/if}
		{@render control()}
	</div>
{:else}
	<FieldRoot
		ids={{ control: inputId, errorText: errorId, helperText: helperId }}
		required={isRequired}
		invalid={showInvalid}
		{disabled}
		readOnly={readonly}
		class={rootClass}
		hideMessageLine
	>
		{#if label}
			<FieldLabel>{label}</FieldLabel>
		{/if}
		{@render control()}
	</FieldRoot>
{/if}
