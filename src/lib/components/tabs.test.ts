import { expect, it } from 'vitest';
import { render } from 'svelte/server';
import Fixture from '../../test/tabs-fixture.svelte';

it('renders the generated list and only the selected lazy panel on the server', () => {
	const { body } = render(Fixture);
	expect(body.match(/role="tab"/g)).toHaveLength(2);
	expect(body).toContain('data-part="indicator"');
	expect(body).toContain('data-disabled');
	expect(body).toContain('inventory');
	expect(body).toContain('class="choice"');
	expect(body).toContain('class="details"');
	expect(body).toContain('17 units in stock');
	expect(body).not.toContain('SKU-123');
});

it('renders the pending fallback inside the selected panel when opted in', () => {
	const { body } = render(Fixture, { props: { boundary: true } });
	expect(body).toContain('Fetching stock');
	expect(body).not.toContain('17 units in stock');
	expect(body.match(/role="tab"/g)).toHaveLength(2);
});
