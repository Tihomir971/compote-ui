<script module lang="ts">
	// The value last typed into any instance: another one bound to it must not take it for stored.
	let typedValue: string | undefined;
</script>

<script lang="ts">
	import { useFieldContext } from '@ark-ui/svelte/field';
	import { onMount, untrack } from 'svelte';
	import { on } from 'svelte/events';
	import { cn } from 'tailwind-variants';
	import { parseAndFormatPhone } from '../../utils/phone';
	import type { PhoneInputProps } from './types';

	const DEFAULT_INVALID_MESSAGE = 'Enter a valid phone number';

	let {
		value = $bindable(''),
		valid = $bindable(false),
		el = $bindable(),
		defaultCountry = 'RS',
		defaultValue,
		label,
		layout = 'vertical',
		id,
		name,
		placeholder,
		disabled,
		readonly,
		invalid,
		invalidMessage,
		required,
		class: className,
		onValueChange,
		oninput,
		onblur,
		oninvalid,
		'aria-invalid': ariaInvalid,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: PhoneInputProps = $props();

	const uid = $props.id();
	// Label, helper and error text come from a surrounding `Field.Root`, as for the other inputs.
	const field = useFieldContext();
	const inputId = $derived(id ?? field?.()?.ids.control ?? `${uid}-number`);

	const isRequired = $derived(required ?? field?.()?.required ?? false);
	const isDisabled = $derived(disabled ?? field?.()?.disabled ?? false);
	const isReadOnly = $derived(readonly ?? field?.()?.readOnly ?? false);
	const fieldInvalid = $derived(!!field?.()?.invalid);
	const describedBy = $derived(
		[ariaDescribedby, field?.()?.ariaDescribedby].filter(Boolean).join(' ') || undefined
	);

	const parse = (next: string) => parseAndFormatPhone(next, defaultCountry);
	const isValid = (next: string) => (next.trim() ? parse(next).valid : !isRequired);

	/** The visible text. Only a user's edit or a change of `value` writes it. */
	let text = $state(untrack(() => parse(value ?? '').display));
	/** The last `value` seen, to tell a change from outside from the component's own. */
	let seen = untrack(() => value ?? '');
	let seenCountry = untrack(() => defaultCountry);
	/** The value that did not come from the user. It never blocks a form. */
	let baseline = $state(seen);
	/** Set by leaving the field or trying to submit, cleared by editing. */
	let touched = $state(false);

	const initial = seen;
	// Before anything renders, so that a binding is right on the server too.
	untrack(() => (valid = isValid(seen)));

	const parsed = $derived(parse(value ?? ''));
	const foreignCountry = $derived(
		parsed.valid && parsed.country !== defaultCountry ? parsed.country : null
	);
	const showInvalid = $derived(invalid ?? (fieldInvalid || (touched && !valid)));

	/** Why the browser should not submit the form, or `''`. */
	function validityMessage(next: string, shown: string): string {
		const blocks = next.trim()
			? next !== baseline && !parse(next).valid
			: // Only spaces satisfy the native `required`, which sees the text.
				isRequired && (next !== '' || shown !== '');
		return blocks ? invalidMessage || DEFAULT_INVALID_MESSAGE : '';
	}

	// The visible input shows the number formatted, so once the page is alive the name moves to
	// a hidden input that holds `value`. Without JavaScript the visible input is what submits.
	let mounted = $state(false);
	let hidden = $state<HTMLInputElement>();
	onMount(() => {
		mounted = true;
	});

	// Typed into the server-rendered input before the page came alive. Read now: hydration
	// overwrites the input with `text`. Only the server's markup counts (`data-phone-ssr`): an input
	// that this one replaces on the client can have the same id.
	const server =
		typeof document === 'undefined'
			? null
			: (document.getElementById(untrack(() => inputId)) as HTMLInputElement | null);
	const early =
		server?.hasAttribute('data-phone-ssr') && server.value !== server.defaultValue
			? server.value
			: undefined;

	/** Applies an edit of the input's text, made by the user. */
	function edit(node: HTMLInputElement, inputType: string | undefined) {
		const raw = node.value;
		const result = parse(raw);
		const next = result.e164 ?? raw.trim();
		const changed = next !== seen;

		// A number that arrived whole (paste, drop, autofill) is formatted at once; typed text
		// is left alone, so that the caret does not move.
		const whole = !inputType || /^insert(FromPaste|FromDrop|ReplacementText)$/.test(inputType);
		text = whole && result.valid ? result.display : raw;
		if (node.value !== text) node.value = text;

		value = seen = typedValue = next;
		valid = isValid(next);
		touched = false;
		// At once: a form may read its fields on this same input event.
		if (hidden) hidden.value = next;
		node.setCustomValidity(validityMessage(next, raw));
		if (changed) onValueChange?.(next, result);
	}

	// Not `oninput`: Svelte delegates that to the root, after the form's own listeners have run.
	function listen(node: HTMLInputElement) {
		return on(node, 'input', (event) => {
			edit(node, (event as InputEvent).inputType);
			oninput?.(event as Event & { currentTarget: EventTarget & HTMLInputElement });
		});
	}

	onMount(() => {
		if (early !== undefined && el) {
			el.value = early;
			edit(el, 'insertText');
		}
	});

	// Follows a `value` that was set from outside.
	$effect.pre(() => {
		const next = value ?? '';
		const country = defaultCountry;
		untrack(() => {
			if (next === seen && country === seenCountry) return;
			if (next !== seen) {
				if (next !== typedValue) baseline = next;
				touched = false;
			}
			seen = next;
			seenCountry = country;
			text = parse(next).display;
		});
	});

	$effect.pre(() => {
		const next = isValid(value ?? '');
		untrack(() => (valid = next));
	});

	$effect(() => {
		el?.setCustomValidity(validityMessage(value ?? '', text));
	});

	// A reset empties the visible input behind the component's back.
	$effect(() => {
		const form = el?.form;
		if (!form) return;
		function onReset(event: Event) {
			const before = seen;
			setTimeout(() => {
				if (event.defaultPrevented) return;
				const next = defaultValue ?? initial;
				value = seen = baseline = next;
				valid = isValid(next);
				text = parse(next).display;
				touched = false;
				if (el) {
					el.value = text;
					el.setCustomValidity(validityMessage(next, text));
				}
				if (hidden) hidden.value = next;
				// A remote form has read the fields by now, still with the old value.
				if (next !== before) onValueChange?.(next, parse(next));
			});
		}
		form.addEventListener('reset', onReset);
		return () => form.removeEventListener('reset', onReset);
	});
</script>

<div
	class={layout === 'horizontal'
		? 'flex w-full flex-row items-center justify-between gap-1.5'
		: 'flex w-full max-w-72 flex-col gap-1.5'}
>
	{#if label}
		<label for={inputId} class="text-sm leading-none font-medium">
			{label}
			{#if isRequired}<span class="text-danger">*</span>{/if}
		</label>
	{/if}
	<div
		class={cn(
			'flex h-9 w-full items-center rounded-md border bg-surface-1 shadow-sm transition-shadow focus-within:ring-1 focus-within:ring-ring',
			'data-disabled:cursor-not-allowed data-disabled:opacity-50',
			showInvalid && 'border-danger focus-within:ring-danger',
			className
		)}
		data-disabled={isDisabled ? '' : undefined}
	>
		<input
			inputmode="tel"
			autocomplete="tel"
			{...restProps}
			bind:this={el}
			type="tel"
			id={inputId}
			data-phone-ssr={mounted ? undefined : ''}
			name={mounted ? null : name}
			value={text}
			placeholder={placeholder ?? (defaultCountry === 'RS' ? '064 123 4567' : undefined)}
			disabled={isDisabled}
			readonly={isReadOnly}
			required={isRequired}
			aria-invalid={ariaInvalid ?? (showInvalid ? true : undefined)}
			aria-describedby={describedBy}
			class="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-ink-dim disabled:cursor-not-allowed"
			{@attach listen}
			onblur={(event) => {
				if (!isDisabled && !isReadOnly) {
					touched = true;
					const result = parse(value ?? '');
					if (result.valid) {
						text = result.display;
						event.currentTarget.value = text;
					}
				}
				onblur?.(event);
			}}
			oninvalid={(event) => {
				touched = true;
				oninvalid?.(event);
			}}
		/>
		{#if foreignCountry}
			<span class="shrink-0 pr-3 text-xs font-medium text-ink-dim">{foreignCountry}</span>
		{/if}
	</div>
	{#if name && mounted}
		<input
			bind:this={hidden}
			type="hidden"
			{name}
			value={value ?? ''}
			disabled={isDisabled}
			form={restProps.form}
		/>
	{/if}
</div>
