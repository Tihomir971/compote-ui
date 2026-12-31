import {
	AsYouType,
	getExampleNumber,
	parsePhoneNumberFromString,
	validatePhoneNumberLength
} from 'libphonenumber-js/max/es6';
import examples from 'libphonenumber-js/examples.mobile.json';
import { countries, parse } from 'svelte-tel-input';
import type { CountryCode, TelInputOptions, ValidationError } from 'svelte-tel-input/types';

export type PhoneFormat = 'international' | 'national';

/** Digits, with an optional leading `+`. */
export function normalizePhoneInput(input: string): string {
	const digits = input.replace(/\D/g, '');
	return input.replace(/[^\d+]/g, '').startsWith('+') ? `+${digits}` : digits;
}

export function callingCodeOf(country: CountryCode | null | undefined): string | undefined {
	return countries.find((c) => c.iso2 === country)?.dialCode;
}

/**
 * Country of an international number, or `null` when the value does not tell
 * (empty, no leading `+`, calling code incomplete). `current` is kept when it
 * shares the calling code and the number is too short to decide.
 */
export function detectPhoneCountry(
	value: string,
	current?: CountryCode | null
): CountryCode | null {
	if (!value.startsWith('+')) return null;
	const typing = new AsYouType();
	typing.input(value);
	const code = typing.getCallingCode();
	if (!code) return null;
	const exact = typing.getCountry();
	if (exact && callingCodeOf(exact)) return exact;
	if (current && callingCodeOf(current) === code) return current;
	const [main] = countries
		.filter((c) => c.dialCode === code)
		.sort((a, b) => a.priority - b.priority);
	return main?.iso2 ?? null;
}

/** Drops the digits that would make the number longer than any number can be. */
export function capPhoneDigits(digits: string, country: CountryCode | null): string {
	let capped = digits.slice(0, digits.startsWith('+') ? 16 : 15);
	const fallback = capped.startsWith('+') ? undefined : (country ?? undefined);
	while (capped.length > 1 && validatePhoneNumberLength(capped, fallback) === 'TOO_LONG') {
		capped = capped.slice(0, -1);
	}
	return capped;
}

function spaced(formatted: string, spaces: boolean): string {
	const text = formatted
		.replace(/[()-]/g, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim();
	return spaces ? text : text.replace(/\s/g, '');
}

/** Formats what is being typed. A trunk prefix (`064…`) stays where it was typed. */
export function formatTypedPhone(
	digits: string,
	country: CountryCode | null,
	spaces = true
): string {
	if (!spaces || !digits) return digits;
	return spaced(new AsYouType(country ?? undefined).input(digits), spaces);
}

/**
 * Display text for a value that did not come from typing. In `national` format a
 * number with the calling code of `home` is shown with its trunk prefix; any
 * other stays international, so it cannot be read as a local one.
 */
export function formatPhoneValue(
	value: string,
	{
		format,
		home,
		spaces = true
	}: { format: PhoneFormat; home: CountryCode | null; spaces?: boolean }
): string {
	// Not an international number: show it exactly as it is stored.
	if (!value.startsWith('+')) return value;
	const phone = parsePhoneNumberFromString(value);
	if (!phone?.isPossible()) return formatTypedPhone(value, null, spaces);
	const national = format === 'national' && phone.countryCallingCode === callingCodeOf(home);
	return spaced(national ? phone.formatNational() : phone.formatInternational(), spaces);
}

export function phonePlaceholder(
	country: CountryCode,
	format: PhoneFormat,
	spaces = true
): string | undefined {
	const phone = getExampleNumber(country, examples);
	if (!phone) return undefined;
	if (format === 'national') return spaced(phone.formatNational(), spaces);
	return spaces ? spaced(phone.formatInternational(), spaces) : phone.number;
}

export function getPhoneError(
	value: string,
	country: CountryCode | null,
	required: boolean,
	options: TelInputOptions = {}
): ValidationError {
	if (!value) return required ? 'REQUIRED' : null;
	const detail = parse(value, country ?? undefined);
	const resolved = detail.countryCode ?? country;
	if (options.lockCountry && country && resolved && resolved !== country) {
		return 'COUNTRY_NOT_ALLOWED';
	}
	if (options.allowedCountries?.length && resolved) {
		if (!options.allowedCountries.includes(resolved)) return 'COUNTRY_NOT_ALLOWED';
	}
	return detail.isPhoneValid ? null : (detail.validationError ?? 'INVALID');
}
