import { describe, expect, it } from 'vitest';
import { parseAndFormatPhone } from './phone';

describe('parseAndFormatPhone', () => {
	it.each([
		['0641234567', '064 123 4567', '+381641234567', 'RS'],
		['064/123-4567', '064 123 4567', '+381641234567', 'RS'],
		['+381 64 123 4567', '064 123 4567', '+381641234567', 'RS'],
		['00381641234567', '064 123 4567', '+381641234567', 'RS'],
		[' 0641234567 ', '064 123 4567', '+381641234567', 'RS'],
		['064123456', '064 123 456', '+38164123456', 'RS'],
		['06701111111', '067 01111111', '+3816701111111', 'RS'],
		['+49 151 12345678', '+49 1511 2345678', '+4915112345678', 'DE'],
		['0038765123456', '+387 65 123 456', '+38765123456', 'BA']
	])('reads %j', (raw, display, e164, country) => {
		expect(parseAndFormatPhone(raw)).toEqual({ valid: true, display, e164, country });
	});

	it('gives no country to a number that has none', () => {
		expect(parseAndFormatPhone('+80012345678')).toMatchObject({
			valid: true,
			e164: '+80012345678',
			country: null
		});
	});

	it.each([
		'06412',
		'003816412',
		'0641234567abc',
		'0641234567 ext. 12',
		'0641234567#123',
		'abc',
		'',
		'   '
	])('rejects %j and keeps it as given', (raw) => {
		expect(parseAndFormatPhone(raw)).toEqual({
			valid: false,
			display: raw,
			e164: null,
			country: null
		});
	});

	it('shows the home country in national format and Serbia as foreign elsewhere', () => {
		expect(parseAndFormatPhone('+4915112345678', 'DE').display).toBe('01511 2345678');
		expect(parseAndFormatPhone('+381641234567', 'DE').display).toBe('+381 64 1234567');
	});

	it('stays international when the national format would not read back', () => {
		expect(parseAndFormatPhone('+992007123456', 'TJ').display).toMatch(/^\+992/);
	});

	it.each([
		['+992007123456', 'TJ'],
		['0641234567', 'RS'],
		['064123456', 'RS'],
		['06701111111', 'RS'],
		['0113456789', 'RS'],
		['+49 151 12345678', 'RS'],
		['+80012345678', 'RS'],
		['+12015550123', 'US'],
		['+381641234567', 'DE']
	] as const)('reads its own display of %s (%s) back to the same number', (raw, home) => {
		const first = parseAndFormatPhone(raw, home);
		expect(first.valid).toBe(true);
		expect(parseAndFormatPhone(first.display, home).e164).toBe(first.e164);
	});
});
