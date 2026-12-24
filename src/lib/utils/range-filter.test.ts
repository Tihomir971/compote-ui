import { describe, expect, it } from 'vitest';
import { mergeRangeFilter, rangeBounds, rangeIncludesEmpty } from './range-filter';

describe('rangeBounds', () => {
	it('reads both bounds of a tuple', () => {
		expect(rangeBounds([1, 5])).toEqual([1, 5]);
		expect(rangeBounds([undefined, 5])).toEqual([undefined, 5]);
	});

	it('has no bounds without a filter value', () => {
		expect(rangeBounds(undefined)).toEqual([undefined, undefined]);
		expect(rangeBounds('5')).toEqual([undefined, undefined]);
	});
});

describe('rangeIncludesEmpty', () => {
	it('is set only by a third item of true', () => {
		expect(rangeIncludesEmpty([1, 5, true])).toBe(true);
		expect(rangeIncludesEmpty([1, 5])).toBe(false);
		expect(rangeIncludesEmpty(undefined)).toBe(false);
	});
});

describe('mergeRangeFilter', () => {
	it('keeps the live other bound when one bound is edited', () => {
		expect(mergeRangeFilter([1, 5], { max: 10 })).toEqual([1, 10]);
	});

	it('does not bring back a bound cleared elsewhere', () => {
		// The filter was reset externally (undefined); editing max must not restore an old min.
		expect(mergeRangeFilter(undefined, { max: 10 })).toEqual([undefined, 10]);
	});

	it('clears a bound set to null', () => {
		expect(mergeRangeFilter([1, 5], { min: null })).toEqual([undefined, 5]);
	});

	it('removes the filter when both bounds end up empty', () => {
		expect(mergeRangeFilter([1, undefined], { min: null })).toBeUndefined();
		expect(mergeRangeFilter(undefined, {})).toBeUndefined();
	});

	it('adds, keeps and drops the empty part', () => {
		expect(mergeRangeFilter([1, 5], { empty: true })).toEqual([1, 5, true]);
		expect(mergeRangeFilter([1, 5, true], { max: 10 })).toEqual([1, 10, true]);
		expect(mergeRangeFilter([1, 5, true], { empty: false })).toEqual([1, 5]);
	});

	it('keeps a filter for empty cells alone, and removes it when unticked', () => {
		expect(mergeRangeFilter([1, undefined, true], { min: null })).toEqual([
			undefined,
			undefined,
			true
		]);
		expect(mergeRangeFilter([undefined, undefined, true], { empty: false })).toBeUndefined();
	});
});
