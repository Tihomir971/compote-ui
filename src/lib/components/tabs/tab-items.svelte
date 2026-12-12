<script lang="ts" generics="T extends TabItem">
	import type { Component, Snippet } from 'svelte';
	import AsyncBoundary, { type AsyncBoundaryProps } from '../async-boundary.svelte';
	import List from './tab-list.svelte';
	import Trigger from './tab-trigger.svelte';
	import Indicator from './tab-indicator.svelte';
	import Content from './tab-content.svelte';
	import type { TabDef, TabItem } from './types';

	interface Props {
		items: readonly T[] & readonly NoInfer<TabDef<T['component']>>[];
		listClass?: string;
		triggerClass?: string;
		contentClass?: string;
		trigger?: Snippet<[item: T]>;
		content?: Snippet<[item: T, renderPanel: Snippet]>;
		boundary?: boolean | Omit<AsyncBoundaryProps, 'children'>;
	}

	let { items, listClass, triggerClass, contentClass, trigger, content, boundary }: Props =
		$props();

	const panels: readonly T[] = $derived(items);
</script>

<List class={listClass}>
	{#each items as item (item.value)}
		<Trigger value={item.value} disabled={item.disabled} class={triggerClass}>
			{#if trigger}{@render trigger(item)}{:else}{item.label}{/if}
		</Trigger>
	{/each}
	<Indicator />
</List>
{#each panels as item (item.value)}
	{#snippet panel()}
		<!-- The collection checks each pair. A dynamic component loses that correlation. -->
		{@const Panel = item.component as Component}
		<Panel {...item.props ?? {}} />
	{/snippet}
	{#snippet body()}
		{#if content}{@render content(item, panel)}{:else}{@render panel()}{/if}
	{/snippet}
	<Content value={item.value} class={contentClass}>
		{#if boundary}
			<AsyncBoundary {...boundary === true ? {} : boundary}>{@render body()}</AsyncBoundary>
		{:else}
			{@render body()}
		{/if}
	</Content>
{/each}
