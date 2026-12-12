<script module lang="ts">
	import type { Snippet } from 'svelte';

	export interface AsyncBoundaryProps {
		children: Snippet;
		loadingMessage?: string;
		errorMessage?: string;
		loading?: Snippet;
		failed?: Snippet<[error: unknown, reset: () => void]>;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from 'tailwind-variants';
	import Button from './button/button.svelte';

	let {
		children,
		loadingMessage = 'Loading...',
		errorMessage = 'Failed to load content',
		loading,
		failed: failure,
		class: className
	}: AsyncBoundaryProps = $props();
	const fallback = $derived(
		cn(
			'flex min-h-32 flex-col items-center justify-center gap-3 p-4 text-center text-sm',
			className
		)
	);
</script>

<svelte:boundary>
	{@render children()}
	{#snippet pending()}
		{#if loading}
			{@render loading()}
		{:else}
			<div role="status" class={cn(fallback, 'text-ink-dim')}>{loadingMessage}</div>
		{/if}
	{/snippet}
	{#snippet failed(error, reset)}
		{#if failure}
			{@render failure(error, reset)}
		{:else}
			<div class={fallback}>
				<p role="alert" class="font-medium text-danger">{errorMessage}</p>
				<Button type="button" variant="outline" size="sm" onclick={reset}>Retry</Button>
			</div>
		{/if}
	{/snippet}
</svelte:boundary>
