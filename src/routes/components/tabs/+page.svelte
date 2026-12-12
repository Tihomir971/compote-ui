<script lang="ts">
	import { Tabs, defineTab, Button } from '#lib';
	import Stock from './stock.svelte';
	import Sales from './sales.svelte';
	import Report from '../async-boundary/report.svelte';

	let quantity = $state(12);
	let active = $state('stock');
	let extra = $state(true);
	const items = $derived([
		defineTab({ value: 'stock', label: 'Stock', component: Stock, props: { quantity } }),
		defineTab({ value: 'sales', label: 'Sales', component: Sales, props: { sku: 'A-101' } }),
		defineTab({ value: 'report', label: 'Report', component: Report, props: { fail: true } }),
		...(extra
			? [
					defineTab({
						value: 'vendors',
						label: 'Vendors',
						component: Stock,
						props: { quantity },
						disabled: true
					})
				]
			: [])
	]);
</script>

<div class="max-w-4xl space-y-5 *:rounded-xl *:border *:border-surface-3 *:bg-surface-1 *:p-4">
	<section class="space-y-4">
		<h2 class="text-lg font-semibold">Inventory · {active}</h2>
		<div class="flex gap-2">
			<Button onclick={() => quantity++}>Add unit</Button>
			<Button variant="outline" onclick={() => (extra = !extra)}>Toggle vendors</Button>
		</div>
		<p class="text-sm text-ink-dim">
			Stock keeps your note when switching tabs. Report fails independently.
		</p>
		<Tabs.Root bind:value={active} lazyMount>
			<Tabs.Items {items} listClass="flex-wrap" boundary={{ errorMessage: 'Report unavailable' }}>
				{#snippet trigger(item)}{item.label}{#if item.value === 'stock'}
						({quantity}){/if}{/snippet}
				{#snippet content(item, renderPanel)}<div class="space-y-2">
						<h3 class="font-medium">{item.label}</h3>
						{@render renderPanel()}
					</div>{/snippet}
			</Tabs.Items>
		</Tabs.Root>
	</section>
	<section>
		<h2 class="mb-2 text-lg font-semibold">Unmount on exit</h2>
		<p class="mb-4 text-sm text-ink-dim">Switching away from Stock clears the note.</p>
		<Tabs.Root defaultValue="sales" lazyMount unmountOnExit>
			<Tabs.Items items={items.slice(0, 2)} />
		</Tabs.Root>
	</section>
</div>
