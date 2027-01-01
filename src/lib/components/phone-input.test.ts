import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import PhoneInput from './phone-input/phone-input.svelte';

const html = (props: Record<string, unknown>) =>
	render(PhoneInput as unknown as Component, { props }).body;

/** The number input's tag, as the server renders it. */
const input = (props: Record<string, unknown>) =>
	html(props).match(/<input[^>]*type="tel"[^>]*>/)?.[0] ?? '';

/** The ISO code next to the input. */
const code = (props: Record<string, unknown>) =>
	html(props).match(/<span class="shrink-0[^"]*">([A-Z]{2})<\/span>/)?.[1];

describe('PhoneInput server render', () => {
	it('shows the value and submits it from the visible input without JavaScript', () => {
		const tag = input({ value: '+381641234567', name: 'phone', id: 'tel' });
		expect(tag).toContain('value="064 123 4567"');
		expect(tag).toContain('name="phone"');
		expect(tag).toContain('id="tel"');
		// What tells the component that text typed into this input came before hydration.
		expect(tag).toContain('data-phone-ssr');
		expect(tag).toContain('inputmode="tel"');
		expect(tag).toContain('autocomplete="tel"');
		expect(tag).not.toContain('aria-invalid');
	});

	it('shows a value that is not a valid number as it is, without marking it yet', () => {
		const tag = input({ value: '+3816412' });
		expect(tag).toContain('value="+3816412"');
		expect(tag).not.toContain('aria-invalid');
	});

	it('names the country of a foreign number only', () => {
		expect(code({ value: '+4915112345678' })).toBe('DE');
		expect(code({ value: '+381641234567' })).toBeUndefined();
		expect(code({ value: '+381641234567', defaultCountry: 'DE' })).toBe('RS');
		expect(code({ value: '+80012345678' })).toBeUndefined();
	});

	it('shows the Serbian example only while Serbia is the default country', () => {
		expect(input({})).toContain('placeholder="064 123 4567"');
		expect(input({ defaultCountry: 'DE' })).not.toContain('placeholder="');
	});

	it('leaves messages to a surrounding Field and marks its own label when required', () => {
		const body = html({ id: 'tel', label: 'Phone', required: true });
		expect(body).toContain('for="tel"');
		expect(body).toContain('text-danger">*<');
		expect(body).not.toContain('data-scope="field"');
		expect(input({ invalid: true })).toContain('aria-invalid="true"');
	});
});
