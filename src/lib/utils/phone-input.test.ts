import { describe, expect, it } from 'vitest';
import {
	capPhoneDigits,
	detectPhoneCountry,
	formatPhoneValue,
	formatTypedPhone,
	getPhoneError,
	normalizePhoneInput,
	phonePlaceholder
} from './phone-input';

const national = { format: 'national', home: 'RS' } as const;

describe('detectPhoneCountry', () => {
	it.each([
		['+381641234567', 'RS'],
		['+36201234567', 'HU'],
		['+14165550123', 'CA'],
		['+12015550123', 'US']
	])('reads the country of %s', (value, country) => {
		expect(detectPhoneCountry(value)).toBe(country);
	});

	it('keeps the current country while a shared calling code cannot decide', () => {
		expect(detectPhoneCountry('+1', 'CA')).toBe('CA');
	});

	it.each(['', '0641234567', '+', '+3'])('does not guess from %j', (value) => {
		expect(detectPhoneCountry(value)).toBeNull();
	});
});

describe('formatPhoneValue', () => {
	it('shows a home number with its trunk prefix', () => {
		expect(formatPhoneValue('+381641234567', national)).toBe('064 1234567');
	});

	it('keeps a foreign number international', () => {
		expect(formatPhoneValue('+36201234567', national)).toBe('+36 20 123 4567');
	});

	it('shows the international format when asked to', () => {
		expect(formatPhoneValue('+381641234567', { ...national, format: 'international' })).toBe(
			'+381 64 1234567'
		);
	});

	it('leaves a stored value that is not international as it is', () => {
		expect(formatPhoneValue('064/123-45', national)).toBe('064/123-45');
	});

	it('can leave out the spaces', () => {
		expect(formatPhoneValue('+381641234567', { ...national, spaces: false })).toBe('0641234567');
	});
});

describe('typing', () => {
	it.each([
		['0641234567', '064 1234567'],
		['+36201234567', '+36 20 123 4567']
	])('formats %s', (digits, shown) => {
		expect(formatTypedPhone(digits, 'RS')).toBe(shown);
	});

	it('keeps only digits and a leading plus', () => {
		expect(normalizePhoneInput(' +381 (64) 1-2+a')).toBe('+3816412');
	});

	it('stops at the longest possible number', () => {
		expect(capPhoneDigits('06412345671234567890', 'RS').length).toBeLessThanOrEqual(15);
	});
});

describe('getPhoneError and phonePlaceholder', () => {
	it('accepts a valid number and an optional empty one', () => {
		expect(getPhoneError('+381641234567', 'RS', true)).toBeNull();
		expect(getPhoneError('', 'RS', false)).toBeNull();
	});

	it('reports a missing or short number', () => {
		expect(getPhoneError('', 'RS', true)).toBe('REQUIRED');
		expect(getPhoneError('+38164', 'RS', false)).not.toBeNull();
	});

	it('writes the national placeholder with the trunk prefix', () => {
		expect(phonePlaceholder('RS', 'national')).toMatch(/^0/);
	});
});
