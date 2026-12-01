<script lang="ts">
	import { Popover } from '@ark-ui/svelte/popover';
	import type { PopoverTriggerProps } from '@ark-ui/svelte/popover';
	import type { Snippet } from 'svelte';
	import { button, type ButtonSize, type ButtonVariant } from '../button/button.variants';
	import type { ClassValue } from 'svelte/elements';

	type BaseProps = Omit<PopoverTriggerProps, 'class' | 'children' | 'asChild'> & {
		class?: ClassValue | null;
	};

	/** Compote renders the `<button>`, styled like `Button`. */
	type StyledProps = BaseProps & {
		children: Snippet;
		variant?: ButtonVariant;
		size?: ButtonSize;
		asChild?: never;
	};

	/** You render the element; `class` is passed through untouched, so no button variants. */
	type AsChildProps = BaseProps & {
		asChild: NonNullable<PopoverTriggerProps['asChild']>;
		children?: never;
		variant?: never;
		size?: never;
	};

	type Props = StyledProps | AsChildProps;

	let { asChild, class: className, variant, size, children, ...restProps }: Props = $props();

	// Styled as a Button (like Menu / Drawer triggers), so a `<Button>` is never nested inside.
	// A string class is tailwind-merged over the variant; arrays / objects are left to Svelte.
	const classes = $derived.by(() => {
		if (asChild) return className;
		if (className == null || typeof className === 'string') {
			return button({ variant, size, class: className });
		}
		return [button({ variant, size }), className];
	});
</script>

<Popover.Trigger {...restProps} {asChild} class={classes}>
	{@render children?.()}
</Popover.Trigger>
