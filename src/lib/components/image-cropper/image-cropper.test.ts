import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import ImageCropper from './image-cropper.svelte';

it.each([undefined, 1])('starts without an active selection for aspectRatio %s', (aspectRatio) => {
	const { body } = render(ImageCropper, { props: { src: '/photo.jpg', aspectRatio } });
	const selection = body.match(/<[^>]+data-part="selection"[^>]*>/)?.[0];
	expect(selection).toMatch(/\shidden\b/);
	expect(body).not.toContain('aria-pressed="true"');
});
