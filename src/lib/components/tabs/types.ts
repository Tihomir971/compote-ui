import type { TabsRootBaseProps } from '@ark-ui/svelte/tabs';
import type { Component } from 'svelte';

export type TabsProps = TabsRootBaseProps;

export interface TabItem {
	value: string;
	label: string;
	disabled?: boolean;
	component: Component<never>;
	props?: object;
}

type PanelProps<P> =
	Record<never, never> extends P
		? { props?: keyof P extends never ? Record<string, never> : P }
		: { props: P };

/** Distribute over components so each panel keeps its own required props. */
export type TabDef<C extends Component<never>> =
	C extends Component<never>
		? Omit<TabItem, 'component' | 'props'> & { component: C } & PanelProps<Parameters<C>[1]>
		: never;

export function defineTab<C extends Component<never>>(
	tab: { component: C } & TabDef<NoInfer<C>>
): TabDef<C> {
	return tab;
}
