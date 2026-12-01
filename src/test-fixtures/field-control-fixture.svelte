<script lang="ts">
	import * as Field from '#lib/components/field';
	import Select from '#lib/components/select/select.svelte';
	import Combobox from '#lib/components/combobox/combobox.svelte';
	import TagsInput from '#lib/components/tags-input/tags-input.svelte';

	let {
		control,
		helperText,
		errorText,
		disabled,
		readOnly
	}: {
		control: 'select' | 'combobox' | 'tags-input';
		helperText?: string;
		errorText?: string;
		disabled?: boolean;
		readOnly?: boolean;
	} = $props();

	const items = [
		{ value: 'a', label: 'A' },
		{ value: 'b', label: 'B' }
	];
</script>

<Field.Root {helperText} {errorText} {disabled} {readOnly}>
	{#if control === 'select'}
		<Select {items} label="Pick" value={null} />
	{:else if control === 'combobox'}
		<Combobox {items} label="Pick" value="a" />
	{:else}
		<!-- A seeded tag, so its delete trigger has something to render on. -->
		<TagsInput label="Tags" value={['x']} />
	{/if}
</Field.Root>
