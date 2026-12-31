import type { Props as TelInputProps } from 'svelte-tel-input/types';

export interface PhoneInputProps extends Omit<
	TelInputProps,
	'value' | 'class' | 'id' | 'readonly' | 'defaultCountry' | 'defaultValue'
> {
	/** The number in E.164 format. */
	value?: string;
	/**
	 * Country used while there is no value; with a value, country and flag come from the number.
	 * Also the home country of `initialFormat="national"`. Setting it never writes `value`.
	 * Read once: it also selects the input implementation.
	 */
	defaultCountry?: TelInputProps['defaultCountry'];
	/** What a form reset restores. Defaults to the value the component started with. */
	defaultValue?: string;
	label?: string;
	layout?: 'vertical' | 'horizontal';
	id?: string;
	/** Submits `value` (E.164) with the form. */
	name?: string | null;
	/** Shown under the input. Pass `null` when there is none to keep the line reserved. */
	helperText?: string | null;
	/** Shown under the input instead of `helperText`, and marks the field invalid. */
	errorText?: string | null;
	/** Accessible name of the country button, and its text while no country is selected. */
	countryLabel?: string;
	searchPlaceholder?: string;
	noResultsText?: string;
	readonly?: boolean;
	invalid?: boolean;
	class?: string;
}
