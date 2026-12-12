<script lang="ts">
	import { AsyncBoundary, Button } from '#lib';
	import Report from './report.svelte';
	let fail = $state(true);
</script>

<section class="max-w-4xl rounded-xl border border-surface-3 bg-surface-1 p-4">
	<h2 class="mb-3 text-lg font-semibold">Async Boundary</h2>
	<p class="mb-4 text-sm text-ink-dim">The first request fails. Enable the report, then retry.</p>
	<Button disabled={!fail} onclick={() => (fail = false)}>Enable report</Button>
	<AsyncBoundary
		loadingMessage="Loading report..."
		errorMessage="Report unavailable"
		class="mt-4 rounded bg-surface-2"
	>
		<Report {fail} />
	</AsyncBoundary>
</section>
