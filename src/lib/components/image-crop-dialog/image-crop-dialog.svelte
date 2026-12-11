<script lang="ts">
	import { untrack } from 'svelte';
	import * as Dialog from '../dialog';
	import ImageCropper from '../image-cropper/image-cropper.svelte';
	import { Button } from '#lib';
	import { fitWithin, processImage } from '#lib/utils/image-processing';
	import type { ImageCropDialogProps } from './types';

	let {
		open = $bindable(),
		imageSrc,
		onConfirm,
		onCancel,
		title = 'Edit Image',
		description = 'Trim or crop the image, then save.',
		aspectRatio = undefined,
		processOptions = undefined,
		confirmLabel = 'Save'
	}: ImageCropDialogProps = $props();

	let processing = $state(false);
	let cropperBusy = $state(false);

	// Edits replace the cropper's src with an object URL; Save uses that result. Every opening
	// starts again from `imageSrc`, so a cancelled edit never comes back.
	// svelte-ignore state_referenced_locally
	let currentSrc = $state(imageSrc);
	let openedFrom: string | undefined;

	// A Save only reports its result if the session it started in is still current. The session
	// ends on cancel/dismiss (synchronously, so a same-tick reopen can't revive it), on close or
	// unmount, and when a different image is loaded while open.
	let saveSession = 0;

	$effect.pre(() => {
		if (!open) return;
		saveSession++;
		currentSrc = imageSrc;
		openedFrom = imageSrc;
	});

	function handleCancel() {
		saveSession++;
		onCancel();
	}

	// The cropper releases its intermediate images on unmount but leaves the displayed one to us.
	// While closing it is disabled, so an edit finishing during the exit animation is dropped.

	function releaseEdited() {
		saveSession++;
		if (openedFrom !== undefined && currentSrc !== openedFrom) URL.revokeObjectURL(currentSrc);
		openedFrom = undefined;
	}

	$effect(() => {
		if (!open) untrack(releaseEdited);
	});

	// Unmounted while open (e.g. the parent removed it): the close path above never ran.
	$effect(() => () => releaseEdited());

	let imageSize = $state<{ width: number; height: number }>();

	const FORMAT_LABELS = { 'image/webp': 'WebP', 'image/jpeg': 'JPEG', 'image/png': 'PNG' };
	const outputSize = $derived(
		imageSize &&
			fitWithin(
				imageSize.width,
				imageSize.height,
				processOptions?.maxWidth,
				processOptions?.maxHeight
			)
	);
	const outputFormat = $derived(FORMAT_LABELS[processOptions?.format ?? 'image/webp']);

	async function handleSave() {
		if (processing || cropperBusy || !imageSize) return;
		const session = saveSession;
		processing = true;
		try {
			let processed: Blob;
			try {
				processed = await processImage(currentSrc, processOptions);
			} catch (error) {
				// Closing released the edited image mid-save; the failure is expected then.
				if (session !== saveSession) return;
				throw error;
			}
			if (session === saveSession) onConfirm(processed);
		} finally {
			processing = false;
		}
	}
</script>

<Dialog.Root
	bind:open
	onOpenChange={(details) => {
		if (!details.open) handleCancel();
	}}
>
	<Dialog.Title>{title}</Dialog.Title>
	<Dialog.Description>{description}</Dialog.Description>

	<div class="mt-4">
		<ImageCropper
			bind:src={currentSrc}
			bind:imageSize
			bind:busy={cropperBusy}
			disabled={processing || !open}
			alt="Image preview"
			{aspectRatio}
		/>
	</div>
	<Dialog.Footer class="mt-4 flex flex-wrap items-center justify-end gap-3">
		{#if outputSize}
			<p class="me-auto text-sm text-ink-dim" aria-live="polite">
				Saves as
				<span class="font-medium text-ink tabular-nums">
					{processOptions?.trim ? 'up to ' : ''}{outputSize.width} × {outputSize.height} px
				</span>
				· {outputFormat}
			</p>
		{/if}
		<Button variant="outline" onclick={handleCancel} disabled={processing}>Cancel</Button>
		<Button onclick={handleSave} disabled={processing || cropperBusy || !imageSize}>
			{processing ? 'Processing...' : confirmLabel}
		</Button>
	</Dialog.Footer>
</Dialog.Root>
