import { filterFn_inNumberRange, type FilterFn, type RowData } from '@tanstack/svelte-table';
import { isEmptyNumber, rangeIncludesEmpty } from '#lib/utils/range-filter';
import type { DataTableFeatures } from './features';

type ResolvedRange = { bounds?: [min: number, max: number]; includeEmpty: boolean };

function hasBound(filterValue: unknown): boolean {
	return (
		Array.isArray(filterValue) &&
		filterValue.slice(0, 2).some((bound) => bound != null && bound !== '')
	);
}

/**
 * Default filter of numeric columns: TanStack's `inNumberRange`, plus cells without a value
 * when the filter value asks for them (see `RangeFilterValue`).
 */
export const numberRangeFilterFn: FilterFn<DataTableFeatures, RowData> = (
	row,
	columnId,
	{ bounds, includeEmpty }: ResolvedRange,
	addMeta
) => {
	if (isEmptyNumber(row.getValue(columnId))) return includeEmpty;
	return bounds !== undefined && filterFn_inNumberRange(row, columnId, bounds, addMeta);
};
numberRangeFilterFn.resolveFilterValue = (filterValue: unknown): ResolvedRange => ({
	bounds: hasBound(filterValue)
		? filterFn_inNumberRange.resolveFilterValue?.(filterValue)
		: undefined,
	includeEmpty: rangeIncludesEmpty(filterValue)
});
numberRangeFilterFn.autoRemove = (filterValue: unknown): boolean =>
	!hasBound(filterValue) && !rangeIncludesEmpty(filterValue);
