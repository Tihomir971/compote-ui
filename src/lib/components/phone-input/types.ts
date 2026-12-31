import type { HTMLInputAttributes } from 'svelte/elements';
import type { CountryCode, ParsedPhone } from '../../utils/phone';

export type { CountryCode, ParsedPhone };

export interface PhoneInputProps extends Omit<
	HTMLInputAttributes,
	'value' | 'class' | 'id' | 'type' | 'name' | 'readonly' | 'defaultValue' | 'children'
> {
	/** Always `tel`; accepted so that a remote form field's attributes can be spread. */
	type?: 'tel';
	/** The number in E.164 format, or the typed text while it is not a valid number. */
	value?: string;
	/** Whether `value` is a valid number, or empty and not required. Read it, do not set it. */
	valid?: boolean;
	/** The visible input. */
	el?: HTMLInputElement;
	/** Country of a number typed without a calling code, shown in national format. */
	defaultCountry?: CountryCode;
	/** What a form reset restores. Defaults to the value the component started with. */
	defaultValue?: string;
	label?: string;
	layout?: 'vertical' | 'horizontal';
	id?: string;
	/** Submits `value` with the form. */
	name?: string | null;
	readonly?: boolean;
	invalid?: boolean;
	/** The browser's message when it blocks a form because of a typed number. */
	invalidMessage?: string;
	class?: string;
	/** Called when the user changes the value, a form reset included. */
	onValueChange?: (value: string, parsed: ParsedPhone) => void;
}
