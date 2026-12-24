<script lang="ts">
	import { untrack } from 'svelte';
	import { Field } from '@ark-ui/svelte/field';
	import { NumberInput } from '@ark-ui/svelte/number-input';
	import type { NumberInputProps } from './types';
	import { PhCaretDown, PhCaretUp } from '#lib/icons';
	import { useLocaleContext } from '@ark-ui/svelte/locale';
	import { toNumberInputValue } from '#lib/utils/number-input-value';
	import {
		getWheelDirection,
		getWheelNextValue,
		getWheelStep
	} from '#lib/utils/number-input-wheel';

	let {
		value = $bindable(),
		readonly,
		label,
		layout = 'vertical',
		name,
		onValueChange,
		...restProps
	}: NumberInputProps = $props();
	const locale = useLocaleContext();
	const rootClass = $derived(
		layout === 'horizontal'
			? 'flex items-center justify-between gap-1.5 w-full data-disabled:opacity-50 data-disabled:grayscale'
			: 'flex flex-col gap-1.5 w-full data-disabled:opacity-50 data-disabled:grayscale'
	);

	type NumberInputApi = { setValue: (n: number) => void; valueAsNumber: number };

	// Shift+wheel steps by `largeStep`, Alt+wheel by `smallStep` (same modifiers as the arrow
	// keys). Capture phase + stopImmediatePropagation keeps Zag's plain-step wheel handler from also
	// firing. Zag only listens while the input is focused, so we do the same.
	function modifierWheel(api: () => NumberInputApi) {
		return (node: HTMLElement) => {
			function onWheel(event: WheelEvent) {
				if (restProps.disabled || readonly) return;
				const input = node.querySelector('input');
				if (!input || document.activeElement !== input) return;
				const stepSize = getWheelStep(event, restProps);
				if (stepSize === null) return;
				event.preventDefault();
				event.stopImmediatePropagation();
				const direction = getWheelDirection(event);
				if (direction === 0) return;
				api().setValue(
					getWheelNextValue({
						current: api().valueAsNumber,
						direction,
						stepSize,
						min: restProps.min,
						max: restProps.max,
						allowOverflow: restProps.allowOverflow
					})
				);
			}
			node.addEventListener('wheel', onWheel, { capture: true, passive: false });
			return () => node.removeEventListener('wheel', onWheel, { capture: true });
		};
	}
</script>

<input type="hidden" {name} value={Number.isNaN(value) ? undefined : value?.toString()} />

<NumberInput.Root
	{...restProps}
	allowMouseWheel
	locale={locale().locale}
	value={toNumberInputValue(value, locale().locale, restProps.defaultValue !== undefined)}
	readOnly={readonly}
	onValueChange={(valueChangeDetails) => {
		onValueChange?.(valueChangeDetails);
		if (isNaN(valueChangeDetails.valueAsNumber)) {
			value = null;
			return;
		}
		value = valueChangeDetails.valueAsNumber;
	}}
	class={rootClass}
>
	{#if label}
		<NumberInput.Label class="text-sm leading-none font-medium">
			{label}
			<Field.RequiredIndicator />
		</NumberInput.Label>
	{/if}
	<NumberInput.Context>
		{#snippet render(api)}
			<!-- Ark passes the formatted value to the input as a live `value`, so Svelte would write
			     `4,00` over a just-typed `4` until Zag restores it a frame later, and a key pressed in
			     between lands behind the decimals. Give it the initial text only; Zag writes every
			     later change to the input itself. -->
			{@const initialText = untrack(() => api().value)}
			<NumberInput.Control class="relative isolate" {@attach modifierWheel(api)}>
				<NumberInput.Input
					value={initialText}
					class="h-9 w-full rounded-md border bg-surface-1 px-3 pr-8 text-right text-sm font-medium tabular-nums shadow-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none data-invalid:border-danger data-invalid:focus-visible:ring-danger"
				/>
				<div
					class="absolute top-px right-px bottom-px z-10 flex w-6 flex-col overflow-hidden rounded-r border-l"
				>
					<NumberInput.IncrementTrigger
						class="inline-flex flex-1 cursor-pointer items-center justify-center border-none text-ink-dim hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:bg-surface-2 disabled:cursor-not-allowed disabled:text-ink-dim"
					>
						<PhCaretUp class="h-4 w-4 shrink-0" />
					</NumberInput.IncrementTrigger>
					<NumberInput.DecrementTrigger
						class="inline-flex flex-1 cursor-pointer items-center justify-center border-t text-ink-dim hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:bg-surface-2 disabled:cursor-not-allowed disabled:text-ink-dim"
					>
						<PhCaretDown class="h-4 w-4 shrink-0" />
					</NumberInput.DecrementTrigger>
				</div>
			</NumberInput.Control>
		{/snippet}
	</NumberInput.Context>
</NumberInput.Root>
