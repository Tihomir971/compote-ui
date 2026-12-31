/**
 * Phone number parsing, exported as `compote-ui/phone`. It has to run without a DOM, without
 * Svelte and in plain Node, so it imports nothing but `libphonenumber-js`.
 */
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';

export type { CountryCode };

export interface ParsedPhone {
	valid: boolean;
	/** The number formatted for reading, or the input as given when it is not valid. */
	display: string;
	/** `null` when the number is not valid. */
	e164: string | null;
	/** `null` when the number is not valid or belongs to no country (`+800…`). */
	country: CountryCode | null;
}

/** `064 123 4567` / `064 123 456`; libphonenumber does not group the subscriber number. */
function formatSerbianMobile(national: string): string | undefined {
	if (!/^6\d{7,8}$/.test(national)) return undefined;
	return `0${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}

/** The number in `text`, with a leading `00` read as `+`. */
function read(text: string, defaultCountry: CountryCode) {
	const input = text.trim().replace(/^00/, '+');
	return input ? parsePhoneNumberFromString(input, { defaultCountry, extract: false }) : undefined;
}

/**
 * Parses a number typed by a person. A number without a calling code is read as one of
 * `defaultCountry`, and a leading `00` as `+`. Text around the number and extensions are
 * not accepted: they would be lost in E.164.
 */
export function parseAndFormatPhone(raw: string, defaultCountry: CountryCode = 'RS'): ParsedPhone {
	const phone = read(raw, defaultCountry);

	if (!phone?.isValid() || phone.ext) {
		return { valid: false, display: raw, e164: null, country: null };
	}

	const country = phone.country ?? null;
	let display: string = phone.formatInternational();
	if (country === defaultCountry) {
		const national =
			(country === 'RS' ? formatSerbianMobile(phone.nationalNumber) : undefined) ??
			phone.formatNational();
		// Some national formats start with `00` (Tajikistan) and would be read back as `+`.
		if (read(national, defaultCountry)?.number === phone.number) display = national;
	}

	return { valid: true, display, e164: phone.number, country };
}
