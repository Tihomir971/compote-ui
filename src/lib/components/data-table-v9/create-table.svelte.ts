import {
	createTable as createSvelteTable,
	functionalUpdate,
	type ColumnDef,
	type Column,
	type ColumnFiltersState,
	type ColumnPinningState,
	type ColumnResizeMode,
	type ColumnSizingState,
	type ColumnVisibilityState,
	type FilterFn,
	type FilterFnOption,
	type Row,
	type RowData,
	type RowSelectionState
} from '@tanstack/svelte-table';
import { useLocaleContext } from '@ark-ui/svelte/locale';
import { onDestroy, untrack, type Component } from 'svelte';
import { renderComponent, renderSnippet } from '@tanstack/svelte-table';
import { dataTableFeatures, type DataTableFeatures } from './features';
import {
	TYPE_NUMBER_FORMAT_DEFAULTS,
	getBooleanCellValue,
	getPhoneCellValue,
	getUrlCellValue,
	type DataTableInstance
} from './data-table-utils';
import { formatPhoneCellValue } from './phone-format';
import { filterKindFor } from './column-filter-kind';
import { numberRangeFilterFn } from './number-range-filter-fn';
import { dateCellTimeZone, formatDateCell } from './date-cell';
import {
	isEmptyDateRange,
	matchesDateRange,
	resolveDateRange,
	type DateRange
} from '../../utils/date-filter';
import { cancelPendingFilterEdits } from './column-filter-editing.svelte';
import {
	changedFilterIds,
	FilterRevisions,
	registerFilterRevisions
} from './filter-revisions.svelte';
import {
	formatSelectValue,
	matchesSelectFilter,
	selectCellValues,
	type SelectFilterValue
} from '../../utils/select-filter';
import type {
	DataTableColumn,
	DataTableGroupColumn,
	DataTableLeafColumn,
	DataTableColumnExportMeta,
	DataTableColumnMeta
} from './types';

const oneOfFilterFn: FilterFn<DataTableFeatures, RowData> = (
	row,
	columnId,
	filterValue: SelectFilterValue[]
) => {
	return matchesSelectFilter(row.getValue(columnId), filterValue);
};
oneOfFilterFn.autoRemove = (val: unknown): boolean => !Array.isArray(val) || val.length === 0;

export type { DataTableInstance };

export type CreateDataTableOptions<T extends RowData> = {
	data: T[];
	columns: DataTableColumn<T>[];
	columnResizeMode?: ColumnResizeMode;
	initialState?: {
		columnVisibility?: ColumnVisibilityState;
		columnSizing?: ColumnSizingState;
		columnPinning?: ColumnPinningState;
		rowSelection?: RowSelectionState;
		sorting?: { id: string; desc: boolean }[];
		columnFilters?: { id: string; value: unknown }[];
	};
	getRowId?: (row: T, index: number, parent?: Row<DataTableFeatures, T>) => string;
	enableRowSelection?: boolean | ((row: Row<DataTableFeatures, T>) => boolean);
	enableMultiRowSelection?: boolean | ((row: Row<DataTableFeatures, T>) => boolean);
	enableSorting?: boolean;
	debugTable?: boolean;
	onColumnVisibilityChange?: (visibility: ColumnVisibilityState) => void;
};

export function createTable<T extends RowData>(options: CreateDataTableOptions<T>) {
	const localeCtx = useLocaleContext();

	// Filter-only columns are forced hidden on every visibility write (TanStack's show-all
	// writes `true` even for columns that can't hide, and a reset can restore a stale `true`),
	// and whenever the columns change (a column added later has no entry, so it'd show).
	const filterOnlyIds = $derived(
		getLeafColumns(options.columns)
			.filter((column) => column.filterOnly)
			.map(getColumnId)
	);

	// Only the creation-time columns matter here; later ones go through the effect below.
	const initialColumnVisibility = untrack(() =>
		hideFilterOnly(
			{
				...createColumnVisibility(options.columns),
				...options.initialState?.columnVisibility
			},
			filterOnlyIds
		)
	);

	// Recompute the resolved column defs only when the source columns change.
	// $derived keeps the reference stable between changes so TanStack's column
	// memoization isn't invalidated on every access. Pass `columns` through a
	// getter (like `data`) to make adding/removing/reordering columns reactive.
	const columnDefs = $derived(createColumns(options.columns, localeCtx));

	const filterRevisions = new FilterRevisions();

	const table = createSvelteTable<DataTableFeatures, T>({
		features: dataTableFeatures,
		get data() {
			return options.data;
		},
		get columns() {
			return columnDefs;
		},
		columnResizeMode: options.columnResizeMode,
		getRowId: options.getRowId,
		enableRowSelection: options.enableRowSelection ?? false,
		enableMultiRowSelection: options.enableMultiRowSelection,
		enableSorting: options.enableSorting,
		// TanStack's default only inspects the FIRST row's value to decide whether a
		// column participates in global search. If that value is null/undefined the
		// column is excluded for the whole table, even when later rows have text.
		// Treat null/undefined as unknown → allow; still exclude non-text values
		// (booleans, objects, arrays) exactly as the default does.
		// Explicit param/return types keep this callback's signature independent of
		// `table` (which it closes over), avoiding a circular type inference. `as
		// never` sidesteps the option's generic-function contextual type — matching
		// the `filterFn as never` pattern above — so it doesn't perturb inference.
		getColumnCanGlobalFilter: ((column: Column<DataTableFeatures, T>): boolean => {
			const value = table
				.getCoreRowModel()
				.flatRows[0]?.getAllCellsByColumnId()
				[column.id]?.getValue();
			return value == null || typeof value === 'string' || typeof value === 'number';
		}) as never,
		// Same write as TanStack's default handler, plus a per-column revision bump so
		// ColumnFilter can tell a filter changed even when it ends on its old value.
		onColumnFiltersChange: ((
			updater: ColumnFiltersState | ((old: ColumnFiltersState) => ColumnFiltersState)
		) => {
			const atom = table.baseAtoms.columnFilters;
			const prev = atom.get();
			atom.set((old: ColumnFiltersState) => functionalUpdate(updater, old));
			filterRevisions.bump(changedFilterIds(prev, atom.get()));
		}) as never,
		// Same write as TanStack's default handler, with filter-only columns kept hidden.
		onColumnVisibilityChange: ((
			updater: ColumnVisibilityState | ((old: ColumnVisibilityState) => ColumnVisibilityState)
		) => {
			table.baseAtoms.columnVisibility.set((old: ColumnVisibilityState) => {
				const next = hideFilterOnly(functionalUpdate(updater, old), filterOnlyIds);
				// TanStack's equality check ran before this normalization: a write asking to show
				// a filter-only column can end where it started, and must not notify as a change.
				return sameVisibility(old, next) ? old : next;
			});
		}) as never,
		debugTable: options.debugTable,
		initialState: {
			columnVisibility: initialColumnVisibility,
			columnSizing: {
				...createColumnSizing(options.columns),
				...options.initialState?.columnSizing
			},
			columnPinning: options.initialState?.columnPinning ?? createColumnPinning(options.columns),
			rowSelection: options.initialState?.rowSelection ?? {},
			sorting: options.initialState?.sorting ?? [],
			columnFilters: options.initialState?.columnFilters ?? []
		}
	});

	// Notify consumers of visibility changes without taking control of the slice
	// (overriding the table's own `onColumnVisibilityChange` option would suppress
	// internal updates). The atom's `subscribe` is an explicit observer that runs
	// the callback outside Svelte's dependency tracking, so consumer-side reads
	// (e.g. a persisted-state proxy the callback writes into) can never become
	// dependencies that re-trigger the notification — the failure mode of
	// observing via $effect. The initial-replay guard compares by reference:
	// table state updates are immutable, so only the subscription's initial
	// emission (if the atom flavor emits one) can match the snapshot.
	if (options.onColumnVisibilityChange) {
		const initialVisibility = table.atoms.columnVisibility.get();
		const subscription = table.atoms.columnVisibility.subscribe((visibility) => {
			if (visibility === initialVisibility) return;
			options.onColumnVisibilityChange?.(visibility);
		});
		onDestroy(() => subscription.unsubscribe());
	}

	// Columns passed through a getter can gain filter-only columns after creation; a no-op
	// write runs them through the handler above. Untracked: only the ids should re-run it.
	$effect.pre(() => {
		void filterOnlyIds;
		untrack(() => table.setColumnVisibility((visibility) => visibility));
	});

	registerFilterRevisions(table, filterRevisions);
	// Debounced filter edits outlive the editors that made them, but not the table.
	onDestroy(() => cancelPendingFilterEdits(table));

	// A reset drops pending filter edits too — including one on a column with no committed
	// filter, whose revision the reset leaves alone, so the edit would otherwise commit
	// afterwards and bring a filter back. TanStack assigns these as own methods of the table
	// (`table.reset` also writes state directly, bypassing onColumnFiltersChange).
	const resetColumnFilters = table.resetColumnFilters;
	table.resetColumnFilters = (defaultState?: boolean) => {
		cancelPendingFilterEdits(table);
		resetColumnFilters(defaultState);
	};
	const resetTable = table.reset;
	table.reset = () => {
		cancelPendingFilterEdits(table);
		resetTable();
		// The reset restores the creation-time visibility straight into the atoms, so a
		// filter-only column added later would show; a no-op write hides it again.
		table.setColumnVisibility((visibility) => visibility);
	};

	return table;
}

function createColumnVisibility<T extends RowData>(columns: DataTableColumn<T>[]) {
	return getLeafColumns(columns).reduce<ColumnVisibilityState>((visibility, column) => {
		visibility[getColumnId(column)] = true;
		return visibility;
	}, {});
}

/** `visibility` with every `ids` column hidden; the same object when none was shown. */
function hideFilterOnly(visibility: ColumnVisibilityState, ids: string[]): ColumnVisibilityState {
	const shown = ids.filter((id) => visibility[id] !== false);
	if (!shown.length) return visibility;
	// Null-prototype like TanStack's own maps, so a `__proto__` column id is a plain key.
	const next: ColumnVisibilityState = Object.assign(Object.create(null), visibility);
	for (const id of shown) next[id] = false;
	return next;
}

function sameVisibility(a: ColumnVisibilityState, b: ColumnVisibilityState): boolean {
	if (a === b) return true;
	const aKeys = Object.keys(a);
	return aKeys.length === Object.keys(b).length && aKeys.every((id) => b[id] === a[id]);
}

function createColumnSizing<T extends RowData>(columns: DataTableColumn<T>[]) {
	return getLeafColumns(columns).reduce<ColumnSizingState>((sizes, column) => {
		if (typeof column.size === 'number') {
			sizes[getColumnId(column)] = column.size;
		}
		return sizes;
	}, {});
}

function createColumnPinning<T extends RowData>(columns: DataTableColumn<T>[]): ColumnPinningState {
	const leafCols = getLeafColumns(columns);
	// Compote exposes `pinned: 'left' | 'right'` publicly; v9 uses logical
	// start/end pinning state, so translate at this boundary.
	return {
		start: leafCols.filter((c) => c.pinned === 'left').map(getColumnId),
		end: leafCols.filter((c) => c.pinned === 'right').map(getColumnId)
	};
}

function createColumns<T extends RowData>(
	columns: DataTableColumn<T>[],
	localeCtx: ReturnType<typeof useLocaleContext>
): ColumnDef<DataTableFeatures, T>[] {
	return columns.map((column) => {
		if (isGroupColumn(column)) {
			return {
				id: getGroupColumnId(column),
				header: column.header,
				columns: createColumns(column.columns, localeCtx),
				meta: {
					align: column.align
				} satisfies DataTableColumnMeta
			};
		}

		const columnId = getColumnId(column);
		const derivedFilterFn = column.filterFn ?? getFilterFnForType(column);
		const columnDef = {
			id: columnId,
			header: column.header,
			size: column.size,
			minSize: column.minSize,
			maxSize: column.maxSize,
			enableResizing: column.enableResizing,
			// A filter-only column's own toggle must not show it.
			enableHiding: column.filterOnly ? false : column.enableHiding,
			enableSorting: column.enableSorting,
			sortDescFirst: column.sortDescFirst,
			enableColumnFilter: column.enableColumnFilter,
			...(derivedFilterFn !== undefined ? { filterFn: derivedFilterFn as never } : {}),
			meta: {
				align: column.align,
				type: column.type,
				formatOptions: column.formatOptions,
				formatLocale: column.formatLocale,
				grow: column.grow,
				sum: column.sum,
				footer: column.footer,
				filterOnly: column.filterOnly,
				export: createExportMeta(column, localeCtx)
			} satisfies DataTableColumnMeta,
			// Select cells may hold an array (multi-value / tag columns): facet each item
			// separately so the Funnel lists options, not value combinations.
			...(column.type === 'select'
				? { getUniqueValues: (row: T) => selectCellValues(readColumnValue(column, row)) }
				: {})
		} satisfies Partial<ColumnDef<DataTableFeatures, T>>;

		if (typeof column.accessorFn === 'function') {
			return {
				...columnDef,
				accessorFn: column.accessorFn,
				cell: (context) =>
					formatCellValue(column, context.getValue(), context.row.original, localeCtx)
			};
		}

		return {
			...columnDef,
			accessorKey: column.accessorKey,
			cell: (context) =>
				formatCellValue(column, context.getValue(), context.row.original, localeCtx)
		};
	}) as ColumnDef<DataTableFeatures, T>[];
}

function readColumnValue<T extends RowData>(column: DataTableLeafColumn<T>, row: T): unknown {
	return typeof column.accessorFn === 'function'
		? column.accessorFn(row)
		: row[column.accessorKey as keyof T];
}

function isGroupColumn<T extends RowData>(
	column: DataTableColumn<T>
): column is DataTableGroupColumn<T> {
	return Array.isArray(column.columns);
}

function getLeafColumns<T extends RowData>(
	columns: DataTableColumn<T>[]
): DataTableLeafColumn<T>[] {
	return columns.flatMap((column) =>
		isGroupColumn(column) ? getLeafColumns(column.columns) : column
	);
}

function getGroupColumnId<T extends RowData>(column: DataTableGroupColumn<T>) {
	return column.id ?? column.header;
}

export function getColumnId<T extends RowData>(column: DataTableLeafColumn<T>): string {
	if (column.id !== undefined) return column.id;
	if ('accessorKey' in column && column.accessorKey !== undefined) return column.accessorKey;
	throw new Error('DataTableColumn with accessorFn requires an id.');
}

/**
 * A calendar-day range filter for a date column, judged in the zone the column is shown in
 * (read on every pass, so it follows a changed local zone like the cells do).
 */
function dateRangeFilterFn(
	formatOptions: Intl.DateTimeFormatOptions | undefined
): FilterFn<DataTableFeatures, RowData> {
	const filterFn: FilterFn<DataTableFeatures, RowData> = (row, columnId, range: DateRange) =>
		matchesDateRange(row.getValue(columnId), range, dateCellTimeZone(formatOptions));
	filterFn.resolveFilterValue = resolveDateRange;
	filterFn.autoRemove = isEmptyDateRange;
	return filterFn;
}

function getFilterFnForType<T extends RowData>(
	column: DataTableLeafColumn<T>
): FilterFnOption<DataTableFeatures, RowData> | undefined {
	switch (filterKindFor(column.type)) {
		case 'range':
			return numberRangeFilterFn;
		case 'boolean':
			return 'equals';
		case 'select':
			return oneOfFilterFn;
		case 'date':
			return dateRangeFilterFn(column.formatOptions as Intl.DateTimeFormatOptions | undefined);
		default:
			return undefined;
	}
}

function applyTypeFormat<T extends RowData>(
	column: DataTableLeafColumn<T>,
	value: unknown,
	localeCtx: ReturnType<typeof useLocaleContext>
): string | number | boolean | null | undefined {
	if (value === null || value === undefined || value === '') return undefined;

	const numDefaults = column.type ? TYPE_NUMBER_FORMAT_DEFAULTS[column.type] : undefined;
	if (numDefaults !== undefined) {
		const numericValue = Number(value);
		if (isNaN(numericValue)) return undefined;
		const locale = column.formatLocale ?? localeCtx().locale;
		return new Intl.NumberFormat(locale, {
			...numDefaults,
			...(column.formatOptions as Intl.NumberFormatOptions | undefined)
		}).format(numericValue);
	}

	if (column.type === 'date' || column.type === 'time' || column.type === 'date-time') {
		return formatDateCell(
			value,
			column.type,
			column.formatLocale ?? localeCtx().locale,
			column.formatOptions as Intl.DateTimeFormatOptions | undefined
		);
	}

	if (column.type === 'boolean') return value ? 'Yes' : 'No';

	if (column.type === 'select') return formatSelectValue(value);

	return value as string | number | boolean;
}

function formatCellValue<T extends RowData>(
	column: DataTableLeafColumn<T>,
	value: unknown,
	row: T,
	localeCtx: ReturnType<typeof useLocaleContext>
) {
	if (column.cellComponent) {
		return renderComponent(
			column.cellComponent as Component<Record<string, unknown>>,
			getCellComponentProps(column, value, row)
		);
	}

	if (column.cellSnippet) {
		return renderSnippet(column.cellSnippet, { value, row });
	}

	return formatCellText(column, value, row, localeCtx) ?? '-';
}

/**
 * A cell's text as the table shows it — `cell`, else type formatting — or undefined when
 * empty. Shared by the cell renderer (which shows `-` for empty) and exports.
 */
function formatCellText<T extends RowData>(
	column: DataTableLeafColumn<T>,
	value: unknown,
	row: T,
	localeCtx: ReturnType<typeof useLocaleContext>
): string | undefined {
	const rendered = column.cell
		? column.cell(value, row)
		: applyTypeFormat(column, value, localeCtx);
	if (rendered === null || rendered === undefined || rendered === '') return undefined;
	return String(rendered);
}

// DataTableCellContent draws these types itself, ignoring `cell`/`cellComponent`.
const BUILT_IN_CELL_TYPES = new Set(['boolean', 'url', 'phone']);

/**
 * The text DataTableCellContent shows for a type it draws itself (`{ text: undefined }` for its
 * `-`), or undefined for any other type. Keep in step with data-table-cell-content.svelte.
 */
function formatBuiltInCellText(
	type: DataTableLeafColumn<RowData>['type'],
	value: unknown
): { text: string | undefined } | undefined {
	switch (type) {
		case 'boolean': {
			const checked = getBooleanCellValue(value);
			return { text: checked === undefined ? undefined : checked ? 'Yes' : 'No' };
		}
		case 'url':
			return { text: getUrlCellValue(value) };
		case 'phone': {
			const phone = getPhoneCellValue(value);
			return { text: phone === undefined ? undefined : formatPhoneCellValue(phone) };
		}
		default:
			return undefined;
	}
}

function createExportMeta<T extends RowData>(
	column: DataTableLeafColumn<T>,
	localeCtx: ReturnType<typeof useLocaleContext>
): DataTableColumnExportMeta {
	const builtIn = column.type !== undefined && BUILT_IN_CELL_TYPES.has(column.type);
	return {
		enabled: column.enableExport ?? column.type !== 'action',
		hasCustomCell: typeof column.cell === 'function' && !builtIn,
		exportValue: column.exportValue as DataTableColumnExportMeta['exportValue'],
		formatText: (value, row) =>
			builtIn
				? formatBuiltInCellText(column.type, value)?.text
				: formatCellText(column, value, row as T, localeCtx),
		formatTypedText: (value) => {
			if (builtIn) return formatBuiltInCellText(column.type, value)?.text;
			const rendered = applyTypeFormat(column, value, localeCtx);
			if (rendered === null || rendered === undefined || rendered === '') return undefined;
			return String(rendered);
		},
		resolveLocale: () => column.formatLocale ?? localeCtx().locale
	};
}

function getCellComponentProps<T extends RowData>(
	column: DataTableLeafColumn<T>,
	value: unknown,
	row: T
) {
	return column.cellProps ? column.cellProps(value, row) : { value, row };
}
