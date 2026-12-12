<script lang="ts">
	let { quantity }: { quantity: number } = $props();
	let note = $state('');
</script>

<p>{quantity} units in stock</p>
<label>Note <input class="rounded border p-1" bind:value={note} /></label>
