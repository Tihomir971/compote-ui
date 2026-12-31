<script lang="ts">
	import { Field, PhoneInput } from '#lib';

	let value = $state('');
	let valid = $state(false);

	let invalidValue = $state('+3816412');
	let disabledValue = $state('+12015550123');

	let requiredValue = $state('');
	let storedValue = $state('+381641234567');
	let foreignValue = $state('+36201234567');
	let outsideValue = $state('');
	let seenOnInput = $state('');
	let submitted = $state('');

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);
		submitted = new URLSearchParams(data as unknown as Record<string, string>).toString();
	}

	function oninput(event: Event) {
		const data = new FormData(event.currentTarget as HTMLFormElement);
		seenOnInput = new URLSearchParams(data as unknown as Record<string, string>).toString();
	}
</script>

<div class="max-w-4xl space-y-5 *:rounded-xl *:border *:border-surface-3 *:bg-surface-1 *:p-4">
	<section>
		<h2 class="mb-4 text-lg font-semibold">Phone Input</h2>
		<div class="flex flex-col gap-4">
			<p class="text-sm text-ink-dim">
				Value: {value || '(empty)'} · Valid: {valid}
			</p>
			<PhoneInput label="Phone number" bind:value bind:valid />
			<PhoneInput label="Horizontal" bind:value layout="horizontal" />
			<PhoneInput label="Default country Germany" bind:value defaultCountry="DE" />
		</div>
	</section>

	<section>
		<h2 class="mb-4 text-lg font-semibold">States</h2>
		<div class="flex flex-col gap-4">
			<PhoneInput label="Stored invalid value" bind:value={invalidValue} />
			<PhoneInput label="Disabled" bind:value={disabledValue} disabled />
			<PhoneInput label="Readonly" bind:value={disabledValue} readonly />
		</div>
	</section>

	<section>
		<h2 class="mb-4 text-lg font-semibold">Form</h2>
		<form id="phone-form" class="flex flex-col gap-4" {onsubmit} {oninput}>
			<PhoneInput
				label="Required"
				id="phone-required"
				name="required"
				bind:value={requiredValue}
				required
			/>
			<PhoneInput label="Stored number" id="phone-stored" name="stored" bind:value={storedValue} />
			<PhoneInput
				label="Stored foreign number"
				id="phone-foreign"
				name="foreign"
				bind:value={foreignValue}
			/>
			<Field.Root helperText="Za inostrane brojeve unesite sa pozivnim brojem (npr. +49...).">
				<Field.Label>Inside Field.Root</Field.Label>
				<PhoneInput name="field" />
			</Field.Root>
			<div class="flex gap-2">
				<button type="submit" class="rounded-md border px-3 py-1 text-sm">Submit</button>
				<button type="reset" class="rounded-md border px-3 py-1 text-sm">Reset</button>
			</div>
			<p class="text-sm text-ink-dim" data-testid="on-input">{seenOnInput}</p>
			<p class="text-sm text-ink-dim" data-testid="submitted">{submitted}</p>
		</form>
		<div class="mt-4">
			<PhoneInput
				label="Outside the form, submitted with it"
				id="phone-outside"
				name="outside"
				form="phone-form"
				bind:value={outsideValue}
			/>
		</div>
	</section>
</div>
