import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import DataTableFixture from '../../../test-fixtures/data-table-fixture.svelte';
import { createDataTableColumnHelper } from './column-helper';
import type { DataTableInstance } from './create-table.svelte';

type Row = { id: string; price: number | null | undefined };

const col = createDataTableColumnHelper<Row>();
const columns = col.columns([col.accessor('price', { header: 'Price', type: 'currency' })]);
const data: Row[] = [
	{ id: 'zero', price: 0 },
	{ id: 'ten', price: 10 },
	{ id: 'fifty', price: 50 },
	{ id: 'null', price: null },
	{ id: 'missing', price: undefined },
	{ id: 'nan', price: NaN }
];

/** Ids of the rows left after filtering the price column by `value`. */
function filteredIds(value: unknown): string[] {
	let table: DataTableInstance<Row> | undefined;
	const result = render(DataTableFixture<Row>, {
		props: {
			options: { data, columns, initialState: { columnFilters: [{ id: 'price', value }] } },
			onTable: (created) => (table = created)
		}
	});
	void result.body; // SSR runs the component when its output is read
	return table!.getRowModel().rows.map((row) => row.original.id);
}

describe('number column filter', () => {
	it('leaves empty cells out of a plain range', () => {
		expect(filteredIds([0, 10])).toEqual(['zero', 'ten']);
		expect(filteredIds([undefined, 10])).toEqual(['zero', 'ten']);
	});

	it('swaps a reversed range', () => {
		expect(filteredIds([10, 0])).toEqual(['zero', 'ten']);
	});

	it('adds empty cells to the range when asked to', () => {
		expect(filteredIds([10, undefined, true])).toEqual(['ten', 'fifty', 'null', 'missing', 'nan']);
	});

	it('shows only empty cells without bounds, never a real 0', () => {
		expect(filteredIds([undefined, undefined, true])).toEqual(['null', 'missing', 'nan']);
	});
});
