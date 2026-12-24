<script lang="ts" generics="T extends RowData">
	import type { Column, RowData } from '@tanstack/svelte-table';
	import Checkbox from '../../checkbox/checkbox.svelte';
	import NumberInput from '../../number-input/number-input.svelte';
	import type { DataTableFeatures } from '../features';
	import { getColumnMeta } from '../data-table-utils';
	import { numberRangeFilterFn } from '../number-range-filter-fn';
	import { isEmptyNumber } from '#lib/utils/range-filter';
	import type { ColumnFilterEditing } from '../column-filter-editing.svelte';

	type Props = {
		column: Column<DataTableFeatures, T, unknown>;
		editing: ColumnFilterEditing;
	};

	let { column, editing }: Props = $props();

	const facetBounds = $derived.by((): [number | undefined, number | undefined] => {
		const vals = column.getFacetedMinMaxValues();
		return vals ? [vals[0] as number, vals[1] as number] : [undefined, undefined];
	});
	const formatOptions = $derived(
		getColumnMeta(column.columnDef)?.formatOptions as Intl.NumberFormatOptions | undefined
	);

	const includeEmpty = $derived(editing.rangeEmpty(column));
	// A column with its own `filterFn` may not understand the "(empty)" part of the value.
	const supportsEmpty = $derived((column.getFilterFn() as unknown) === numberRangeFilterFn);
	const emptyCount = $derived.by(() => {
		if (!supportsEmpty) return 0;
		let count = 0;
		for (const [value, rows] of column.getFacetedUniqueValues()) {
			if (isEmptyNumber(value)) count += rows;
		}
		return count;
	});
</script>

<div>
	<!-- From and To share a row when both fit, else they stack; equal label widths keep the inputs aligned. -->
	<div
		class="flex flex-wrap gap-x-3 gap-y-1.5 **:data-[part=control]:flex-1 **:data-[part=label]:min-w-9 **:data-[part=label]:shrink-0"
	>
		<div class="min-w-0 flex-1 basis-36">
			<NumberInput
				layout="horizontal"
				label="From"
				bind:value={
					() => editing.rangeBound(column, 'min'),
					(bound) => editing.editRange(column, 'min', bound ?? null)
				}
				min={facetBounds[0]}
				max={facetBounds[1]}
				{formatOptions}
			/>
		</div>
		<div class="min-w-0 flex-1 basis-36">
			<NumberInput
				layout="horizontal"
				label="To"
				bind:value={
					() => editing.rangeBound(column, 'max'),
					(bound) => editing.editRange(column, 'max', bound ?? null)
				}
				min={facetBounds[0]}
				max={facetBounds[1]}
				{formatOptions}
			/>
		</div>
	</div>

	{#if supportsEmpty && (emptyCount > 0 || includeEmpty)}
		<div class="mt-1.5 flex min-h-7 items-center gap-2 rounded-sm pr-2 hover:bg-surface-2">
			<Checkbox
				size="sm"
				label="(empty)"
				class="min-h-7 flex-1 px-2"
				checked={includeEmpty}
				onCheckedChange={({ checked }) => editing.editRangeEmpty(column, checked === true)}
			/>
			<span class="text-xs text-ink-dim tabular-nums">{emptyCount}</span>
		</div>
	{/if}
</div>
