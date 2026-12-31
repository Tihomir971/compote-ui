<script lang="ts">
	import { Field, PhoneInput } from '#lib';
	import type { CountryCode } from 'svelte-tel-input/types';

	let value = $state('');
	let country = $state<CountryCode | null>('RS');
	let valid = $state(false);

	let invalidValue = $state('+1');
	let invalidCountry = $state<CountryCode | null>('US');
	let invalidValid = $state(false);

	let disabledValue = $state('+12015550123');
	let disabledCountry = $state<CountryCode | null>('US');

	let defaultValue = $state('');
	let storedValue = $state('+381641234567');
	let foreignValue = $state('+36201234567');
	let submitted = $state('');

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const data = new FormData(event.currentTarget as HTMLFormElement);
		submitted = new URLSearchParams(data as unknown as Record<string, string>).toString();
	}
</script>

<div class="max-w-4xl space-y-5 *:rounded-xl *:border *:border-surface-3 *:bg-surface-1 *:p-4">
	<section>
		<h2 class="mb-4 text-lg font-semibold">Phone Input</h2>
		<div class="flex flex-col gap-4">
			<p class="text-sm text-ink-dim">
				Value: {value || '(empty)'} · Country: {country ?? '(none)'} · Valid: {valid}
			</p>
			<PhoneInput label="Phone number" bind:value bind:country bind:valid />

			<PhoneInput label="Horizontal" bind:value bind:country bind:valid layout="horizontal" />

			<PhoneInput
				label="National format"
				bind:value
				bind:country
				bind:valid
				initialFormat="national"
				placeholderFormat="national"
			/>
		</div>
	</section>

	<section>
		<h2 class="mb-4 text-lg font-semibold">States</h2>
		<div class="flex flex-col gap-4">
			<PhoneInput
				label="Invalid"
				bind:value={invalidValue}
				bind:country={invalidCountry}
				bind:valid={invalidValid}
			/>
			<PhoneInput
				label="Disabled"
				bind:value={disabledValue}
				bind:country={disabledCountry}
				disabled
			/>
			<PhoneInput
				label="Readonly"
				bind:value={disabledValue}
				bind:country={disabledCountry}
				readonly
			/>
		</div>
	</section>

	<section>
		<h2 class="mb-4 text-lg font-semibold">Default country, national format, form</h2>
		<form class="flex flex-col gap-4" {onsubmit}>
			<PhoneInput
				label="Empty, defaults to Serbia"
				id="phone-empty"
				name="empty"
				bind:value={defaultValue}
				defaultCountry="RS"
				initialFormat="national"
				required
				helperText="E.g. 064 123 4567"
			/>
			<PhoneInput
				label="Stored number"
				id="phone-stored"
				name="stored"
				bind:value={storedValue}
				defaultCountry="RS"
				initialFormat="national"
				errorText={storedValue ? null : 'Phone number is required.'}
			/>
			<PhoneInput
				label="Stored foreign number"
				id="phone-foreign"
				name="foreign"
				bind:value={foreignValue}
				defaultCountry="RS"
				initialFormat="national"
				countryLabel="Država"
				searchPlaceholder="Pretraga"
				noResultsText="Nema rezultata"
			/>
			<Field.Root required helperText="Label and message of a surrounding Field">
				<Field.Label>Inside Field.Root</Field.Label>
				<PhoneInput name="outer" defaultCountry="RS" initialFormat="national" />
			</Field.Root>
			<div class="flex gap-2">
				<button type="submit" class="rounded-md border px-3 py-1 text-sm">Submit</button>
				<button type="reset" class="rounded-md border px-3 py-1 text-sm">Reset</button>
			</div>
			<p class="text-sm text-ink-dim">
				Values: {defaultValue || '(empty)'} · {storedValue || '(empty)'} · {foreignValue ||
					'(empty)'}
			</p>
			<p class="text-sm text-ink-dim" data-testid="submitted">{submitted}</p>
		</form>
	</section>
</div>
