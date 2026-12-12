<script lang="ts">
	import * as Tabs from '../lib/components/tabs';
	import { defineTab } from '../lib/components/tabs/types';
	import Stock from '../routes/components/tabs/stock.svelte';
	import Sales from '../routes/components/tabs/sales.svelte';
	let { boundary = false }: { boundary?: boolean } = $props();
	const items = [
		defineTab({ value: 'stock', label: 'Stock', component: Stock, props: { quantity: 17 } }),
		defineTab({
			value: 'sales',
			label: 'Sales',
			component: Sales,
			props: { sku: 'SKU-123' },
			disabled: true
		})
	];
</script>

<Tabs.Root defaultValue="stock" lazyMount>
	<Tabs.Items
		{items}
		boundary={boundary && { loadingMessage: 'Fetching stock' }}
		listClass="inventory"
		triggerClass="choice"
		contentClass="details"
	/>
</Tabs.Root>
