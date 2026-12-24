/**
 * Value handling for numeric range filters: the filter value is a `[min, max]` tuple where
 * either bound may be `undefined`. A third item `true` also matches cells without a value;
 * with no bounds it matches only those (like picking just "(empty)" in a select filter).
 */

export type RangeBounds = [min: number | undefined, max: number | undefined];
export type RangeFilterValue = RangeBounds | [...RangeBounds, includeEmpty: true];

/** Edits made in the UI but not committed yet; a `null` bound means it was cleared. */
export type PendingRange = { min?: number | null; max?: number | null; empty?: boolean };

/** Whether a numeric cell has no value: the values the table shows as the `-` placeholder. */
export function isEmptyNumber(value: unknown): boolean {
	return value == null || value === '' || Number.isNaN(value);
}

/** The `[min, max]` bounds of a range filter value, or both undefined when there is none. */
export function rangeBounds(filterValue: unknown): RangeBounds {
	if (!Array.isArray(filterValue)) return [undefined, undefined];
	const [min, max] = filterValue as unknown[];
	return [typeof min === 'number' ? min : undefined, typeof max === 'number' ? max : undefined];
}

/** Whether a range filter value also matches cells without a value. */
export function rangeIncludesEmpty(filterValue: unknown): boolean {
	return Array.isArray(filterValue) && filterValue[2] === true;
}

/**
 * The filter value after committing `pending` edits onto the current filter value. A part
 * that wasn't edited keeps its current (live) value, so a stale bound can't come back after
 * the filter was changed elsewhere. Returns `undefined` when nothing is left to filter by,
 * which removes the filter.
 */
export function mergeRangeFilter(
	current: unknown,
	pending: PendingRange
): RangeFilterValue | undefined {
	const [currentMin, currentMax] = rangeBounds(current);
	const min = 'min' in pending ? (pending.min ?? undefined) : currentMin;
	const max = 'max' in pending ? (pending.max ?? undefined) : currentMax;
	if (pending.empty ?? rangeIncludesEmpty(current)) return [min, max, true];
	return min === undefined && max === undefined ? undefined : [min, max];
}
