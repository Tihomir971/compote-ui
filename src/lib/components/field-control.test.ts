import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import type { Component } from 'svelte';
import FieldControlFixture from '../../test-fixtures/field-control-fixture.svelte';

type Control = 'select' | 'combobox' | 'tags-input';

/** The element a screen reader lands on for each control. */
const focusTarget: Record<Control, RegExp> = {
	select: /<button[^>]*data-part="trigger"[^>]*>/,
	combobox: /<input[^>]*data-part="input"[^>]*>/,
	'tags-input': /<input[^>]*data-part="input"[^>]*>/
};

function renderControl(control: Control, props: Record<string, unknown> = {}) {
	const { body } = render(FieldControlFixture as Component, { props: { control, ...props } });
	const tag = body.match(focusTarget[control])?.[0] ?? '';
	return { body, tag };
}

describe.each<Control>(['select', 'combobox', 'tags-input'])('%s inside Field', (control) => {
	// aria-describedby (helper / error text) is wired by Ark on mount, from the DOM, so SSR
	// cannot see it; it is checked in the browser, not here.
	it('inherits invalid from the field', () => {
		const { tag } = renderControl(control, { errorText: 'Required' });
		expect(tag).toContain('aria-invalid="true"');
	});

	it('inherits disabled from the field', () => {
		const { tag } = renderControl(control, { disabled: true });
		// Exact attribute — the class list also contains Tailwind's `disabled:` variant.
		expect(tag).toMatch(/\sdisabled(=""|[\s>])/);
	});

	it('inherits readOnly from the field', () => {
		const { tag } = renderControl(control, { readOnly: true });
		expect(tag).toMatch(/\s(readonly|aria-readonly="true"|data-readonly)/);
	});
});

/** The wrapper-rendered affordance that removes a value, hidden when read-only. */
const removeAffordance = {
	combobox: 'data-part="clear-trigger"',
	'tags-input': 'data-part="item-delete-trigger"'
} as const;

describe.each(Object.entries(removeAffordance))('%s read-only via Field', (control, part) => {
	it('renders the remove affordance when editable', () => {
		const { body } = renderControl(control as Control);
		expect(body).toContain(part);
	});

	it('hides it when the field is read-only', () => {
		const { body } = renderControl(control as Control, { readOnly: true });
		expect(body).not.toContain(part);
	});
});
