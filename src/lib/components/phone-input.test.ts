import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import PhoneInput from './phone-input/phone-input.svelte';

const html = (props: Record<string, unknown>) =>
	render(PhoneInput as unknown as Component, { props }).body;

/** The number input's tag, as the server renders it. */
const input = (props: Record<string, unknown>) =>
	html(props).match(/<input[^>]*type="tel"[^>]*>/)?.[0] ?? '';

const national = { defaultCountry: 'RS', initialFormat: 'national' };

describe('PhoneInput server render', () => {
	it('shows the value and submits it from the visible input without JavaScript', () => {
		const tag = input({ ...national, value: '+381641234567', name: 'phone', id: 'tel' });
		expect(tag).toContain('value="064 1234567"');
		expect(tag).toContain('name="phone"');
		expect(tag).toContain('id="tel"');
		expect(tag).not.toContain('aria-invalid');
	});

	it.each([
		['no new props', {}],
		['a default country', national]
	])('takes the flag from the number with %s', (_label, props) => {
		const body = html({ ...props, value: '+36201234567' });
		expect(body).toContain('flag-hu');
	});

	it('shows the flag of the default country while empty', () => {
		expect(html(national)).toContain('flag-rs');
	});

	it('says Country only with neither a value nor a default country', () => {
		expect(html({})).toContain('>Country<');
		expect(html({ countryLabel: 'Država' })).toContain('aria-label="Država"');
	});

	it('leaves messages to a surrounding Field and marks its own label when required', () => {
		const body = html({ id: 'tel', label: 'Phone', required: true });
		expect(body).toContain('for="tel"');
		expect(body).toContain('text-danger">*<');
		expect(body).not.toContain('data-scope="field"');
		expect(input({ invalid: true, 'aria-invalid': true })).toContain('aria-invalid="true"');
	});
});
