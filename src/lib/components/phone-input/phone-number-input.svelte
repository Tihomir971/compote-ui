<!--
	The number input used instead of svelte-tel-input's `TelInput` when `initialFormat="national"`
	or `defaultCountry` is set. `TelInput` drops the trunk prefix in national format, rewrites the
	value on mount and clears it when the country changes. This one writes `value` only in
	response to the user.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { on } from 'svelte/events';
	import { parse } from 'svelte-tel-input';
	import type { CountryCode, Props as TelInputProps } from 'svelte-tel-input/types';
	import {
		callingCodeOf,
		capPhoneDigits,
		detectPhoneCountry,
		formatPhoneValue,
		formatTypedPhone,
		getPhoneError,
		normalizePhoneInput,
		phonePlaceholder
	} from '#lib/utils/phone-input';

	type Props = Omit<TelInputProps, 'class' | 'value'> & { value: string; class?: string };

	let {
		value = $bindable(''),
		country = $bindable(null),
		valid = $bindable(false),
		validationError = $bindable(null),
		detailedValue = $bindable(null),
		el = $bindable(),
		defaultCountry = null,
		initialFormat = 'international',
		placeholderFormat,
		placeholder,
		options,
		id,
		required,
		disabled,
		readonly,
		onValueChange,
		onCountryChange,
		onValidityChange,
		onLoad,
		// Part of TelInput's API with no use here; kept off the input.
		/* eslint-disable @typescript-eslint/no-unused-vars */
		onError: _onError,
		validateProps: _validateProps,
		/* eslint-enable @typescript-eslint/no-unused-vars */
		'aria-invalid': ariaInvalid,
		onblur,
		oninput,
		...rest
	}: Props = $props();

	const spaces = $derived(options?.spaces ?? true);
	const validateOn = $derived(options?.validateOn ?? 'always');

	const format = (next: string) =>
		formatPhoneValue(next, {
			format: initialFormat,
			home: defaultCountry ?? country,
			spaces
		});

	let text = $state(untrack(() => format(value)));
	/** The last value this component has seen, to tell a change from outside from its own. */
	let seen = untrack(() => value);

	// Typed into the server-rendered input before the page came alive. Read now: hydration
	// overwrites the input with `text`.
	const server =
		typeof document === 'undefined'
			? null
			: (document.getElementById(untrack(() => id) ?? '') as HTMLInputElement | null);
	const early = server && server.value !== server.defaultValue ? server.value : undefined;

	const shownPlaceholder = $derived(
		(options?.autoPlaceholder ?? true) && country
			? phonePlaceholder(country, placeholderFormat ?? initialFormat, spaces)
			: (placeholder ?? undefined)
	);

	function validate() {
		const error = getPhoneError(value, country, !!required, options);
		valid = error === null;
		validationError = error;
		onValidityChange?.(valid, error);
	}

	function commit(next: string) {
		detailedValue = next ? parse(next, country ?? undefined) : null;
		value = seen = detailedValue?.e164 ?? next;
		if (validateOn !== 'blur') validate();
		onValueChange?.(value, detailedValue);
	}

	/** Applies an edit of the input's text, made by the user. */
	function edit(node: HTMLInputElement, inputType: string) {
		const caret = node.selectionStart ?? node.value.length;
		let before = node.value.slice(0, caret).replace(/[^\d+]/g, '').length;
		let digits = normalizePhoneInput(node.value);
		// Only a space was deleted, and formatting would put it back: delete the digit next to it.
		if (inputType.startsWith('delete') && digits === normalizePhoneInput(text)) {
			const backward = !inputType.endsWith('Forward');
			const index = backward ? before - 1 : before;
			if (index >= 0) {
				digits = digits.slice(0, index) + digits.slice(index + 1);
				if (backward) before--;
			}
		}
		digits = capPhoneDigits(digits, country);

		const detected = detectPhoneCountry(digits, country);
		if (detected && detected !== country && !options?.lockCountry) {
			country = detected;
			onCountryChange?.(detected);
		}

		text = formatTypedPhone(digits, country, spaces);
		node.value = text;
		let position = 0;
		for (let seenDigits = 0; position < text.length && seenDigits < before; position++) {
			if (/[\d+]/.test(text[position])) seenDigits++;
		}
		if (document.activeElement === node) node.setSelectionRange(position, position);
		commit(digits);
	}

	// Not `oninput`: Svelte delegates that to the root, after the form's own listeners have run.
	function listen(node: HTMLInputElement) {
		return on(node, 'input', (event) => {
			edit(node, (event as InputEvent).inputType ?? '');
			oninput?.(event as Event & { currentTarget: EventTarget & HTMLInputElement });
		});
	}

	/** A country picked from the list: a number of the previous country no longer applies. */
	export function pick(next: CountryCode | null) {
		if (next === country) return;
		country = next;
		text = '';
		if (value) commit('');
	}

	/** Shows `value` again, after a form reset has put back the input's initial text. */
	export function redisplay() {
		text = format(value);
		if (el) el.value = text;
	}

	/** Follows a value that was set from outside. */
	function follow() {
		seen = value;
		const detected = detectPhoneCountry(value, country);
		if (detected) {
			if (callingCodeOf(detected) !== callingCodeOf(country)) country = detected;
		} else if (!value && defaultCountry) {
			country = defaultCountry;
		}
		text = format(value);
		detailedValue = value ? parse(value, country ?? undefined) : null;
		validate();
	}

	$effect.pre(() => {
		const next = value;
		untrack(() => {
			if (next !== seen) follow();
		});
	});

	onMount(() => {
		if (early !== undefined && el) {
			el.value = early;
			edit(el, 'insertText');
		} else if (value) {
			detailedValue = parse(value, country ?? undefined);
			validate();
		}
		onLoad?.();
	});
</script>

<input
	{...rest}
	bind:this={el}
	{id}
	{required}
	{disabled}
	{readonly}
	type="tel"
	value={text}
	placeholder={shownPlaceholder}
	aria-invalid={ariaInvalid ?? (valid || !value ? undefined : true)}
	{@attach listen}
	onblur={(event) => {
		if (!disabled && !readonly && validateOn !== 'input') validate();
		onblur?.(event);
	}}
/>
