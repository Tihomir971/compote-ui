<script lang="ts">
	let { fail }: { fail: boolean } = $props();
	async function loadReport(shouldFail: boolean) {
		await new Promise((resolve) => setTimeout(resolve, 600));
		if (shouldFail) throw new Error('Report unavailable');
		return 'Report ready';
	}
</script>

<p>{await loadReport(fail)}</p>
