import { Tabs, defineTab, type TabDef } from '#lib';
import type { Component, ComponentInternals } from 'svelte';

declare const Attributes: Component<{ variantId: number; itemId: number }>;
declare const Sales: Component<{ sku: string }>;
declare const Optional: Component<{ title?: string }>;
declare const Empty: Component;
declare const internals: ComponentInternals;
const base = { value: 'sales', label: 'Sales', component: Sales };

export const tabs = [
	defineTab({ ...base, props: { sku: 'A' } }),
	defineTab({
		value: 'attributes',
		label: 'Attributes',
		component: Attributes,
		props: { variantId: 2, itemId: 1 }
	}),
	defineTab({ value: 'optional', label: 'Optional', component: Optional }),
	defineTab({ value: 'empty', label: 'Empty', component: Empty })
] satisfies TabDef<typeof Sales | typeof Attributes | typeof Optional | typeof Empty>[];

Tabs.Items(internals, { items: tabs });
// @ts-expect-error Raw definitions also require the component's props
Tabs.Items(internals, { items: [base] });
// @ts-expect-error This component accepts no props
defineTab({ ...base, component: Empty, props: { sku: 'A' } });

// @ts-expect-error Sales requires props
defineTab(base);
// @ts-expect-error Missing itemId
defineTab({ ...base, component: Attributes, props: { variantId: 1 } });
// @ts-expect-error Wrong sku type
defineTab({ ...base, props: { sku: 1 } });
// @ts-expect-error Unknown prop
defineTab({ ...base, props: { sku: 'A', typo: true } });
