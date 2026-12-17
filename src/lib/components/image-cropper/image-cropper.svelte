<script lang="ts">
	import { ImageCropper, useImageCropper } from '@ark-ui/svelte/image-cropper';
	import { tick, untrack } from 'svelte';
	import type { ImageCropperProps } from './types';
	import { Button } from '#lib';
	import * as ToggleGroup from '../toggle-group';
	import { cropImage, processImage, rotateImage } from '#lib/utils/image-processing';
	import type { ProcessImageOptions } from '#lib/utils/image-processing';
	import {
		PhArrowClockwise,
		PhArrowCounterClockwise,
		PhArrowUUpLeft,
		PhCrop,
		PhFrameCorners,
		PhImage,
		PhMagnifyingGlass,
		PhWarning
	} from '#lib/icons';

	let {
		src = $bindable(),
		alt = 'Image',
		aspectRatio = $bindable(),
		rotation = $bindable(0),
		onRotationChange,
		imageSize = $bindable(),
		busy = $bindable(false),
		disabled = false,
		getCroppedImage = $bindable(),
		getCropData = $bindable(),
		getProcessedImage = $bindable(),
		...cropperProps
	}: ImageCropperProps = $props();

	const ASPECT_RATIO_OPTIONS = [
		{ label: 'Free', value: undefined as number | undefined },
		{ label: '1:1', value: 1 },
		{ label: '4:3', value: 4 / 3 },
		{ label: '16:9', value: 16 / 9 },
		{ label: '9:16', value: 9 / 16 }
	];

	type Size = { width: number; height: number };

	let naturalSize = $state<Size>();
	let editing = $state(false);
	// Free uses undefined for its ratio, so activation is separate from aspectRatio.
	let selectionActive = $state(false);
	let imageEl = $state<HTMLImageElement | null>(null);
	// The src whose <img> has loaded and whose selection has been reset (or that failed to load).
	// Edits stay locked until it matches the current src, so Crop never uses the coordinates of
	// a previous image.
	let loadedSrc = $state<string>();
	let failedSrc = $state<string>();
	const loadFailed = $derived(!!src && failedSrc === src);
	const locked = $derived(disabled || editing || loadedSrc !== src);

	$effect(() => {
		busy = editing || (!!src && loadedSrc !== src && failedSrc !== src);
	});

	// Bumped whenever a new load starts, so callbacks of an older load are ignored even when the
	// same src comes back.
	let loadGeneration = 0;
	$effect.pre(() => {
		void src;
		loadGeneration++;
		selectionActive = false;
		loadedSrc = undefined;
		failedSrc = undefined;
	});

	// Compares resolved URLs: after hydration the <img> keeps the server's src attribute, which
	// may be written differently (e.g. relative vs absolute) but points at the same image.
	function showsCurrentSrc(el: HTMLImageElement) {
		if (!src) return false;
		try {
			return el.src === new URL(src, document.baseURI).href;
		} catch {
			return false;
		}
	}

	async function handleImageLoaded(el: HTMLImageElement) {
		const loading = src;
		const generation = loadGeneration;
		if (!showsCurrentSrc(el) || !el.naturalWidth) return;
		naturalSize = { width: el.naturalWidth, height: el.naturalHeight };
		imageSize = naturalSize;
		// Ark takes the size from this same <img>, but sizes its default selection from the
		// viewport, which only takes the new aspect ratio after this render: re-centre the
		// selection once layout has settled.
		await tick();
		requestAnimationFrame(() => {
			if (destroyed || generation !== loadGeneration) return;
			imageCropper().reset();
			loadedSrc = loading;
		});
	}

	function handleImageError(el: HTMLImageElement) {
		if (!showsCurrentSrc(el)) return;
		failedSrc = src;
		imageSize = undefined;
	}

	// An image that finished (from cache, or before hydration) may never fire load/error here.
	$effect(() => {
		void src;
		const el = imageEl;
		if (!el?.complete || !untrack(() => showsCurrentSrc(el))) return;
		untrack(() => (el.naturalWidth ? handleImageLoaded(el) : handleImageError(el)));
	});

	function retryLoad() {
		if (!imageEl || !src) return;
		loadGeneration++;
		failedSrc = undefined;
		imageEl.setAttribute('src', src);
	}

	const imageCropper = useImageCropper(() => ({
		...cropperProps,
		aspectRatio,
		rotation,
		onRotationChange: (e) => {
			rotation = e.rotation;
			onRotationChange?.(e);
		}
	}));

	getCroppedImage = (options) => imageCropper().getCroppedImage(options);
	getCropData = () => imageCropper().getCropData();
	getProcessedImage = (opts?: ProcessImageOptions) =>
		selectionActive ? cropImage(src, imageCropper().getCropData(), opts) : processImage(src, opts);

	// getCropData() measures the DOM, so it only runs in the browser once the image is ready.
	const cropData = $derived(
		selectionActive && loadedSrc ? imageCropper().getCropData() : undefined
	);
	const imageRatio = $derived(naturalSize ? naturalSize.width / naturalSize.height : 1);
	const baseZoom = $derived(cropperProps.defaultZoom ?? 1);
	const zoom = $derived(imageCropper().zoom);
	const isZoomed = $derived(Math.abs(zoom - baseZoom) > 0.005);
	const selectionIsWholeImage = $derived(
		!naturalSize ||
			!cropData ||
			(cropData.x <= 0 &&
				cropData.y <= 0 &&
				cropData.width >= naturalSize.width &&
				cropData.height >= naturalSize.height)
	);
	const ratioValue = $derived(
		selectionActive
			? ASPECT_RATIO_OPTIONS.filter((o) => o.value === aspectRatio).map((o) => o.label)
			: []
	);

	// Intermediate edits stay lossless and full-size; resizing/encoding happens once on save.
	const EDIT_OPTIONS: ProcessImageOptions = {
		format: 'image/png',
		maxWidth: Infinity,
		maxHeight: Infinity
	};

	type Snapshot = { src: string } & Size;

	// `top` is the URL of our latest edit; if `src` was replaced from outside, the stack no
	// longer applies to it and Undo is unavailable.
	type History = { entries: Snapshot[]; top: string };
	let history = $state<History>();
	const undoStack = $derived(history?.top === src ? history.entries : []);
	const originalSize = $derived(undoStack[0]);

	// Object URLs this component created. Only these are ever revoked: the caller's own URLs
	// (the original image, or anything set on `src` from outside) are never touched.
	const created: string[] = [];

	function revoke(url: string) {
		const index = created.indexOf(url);
		if (index === -1) return;
		created.splice(index, 1);
		URL.revokeObjectURL(url);
	}

	// `keep` is the image still displayed/bound, which belongs to the caller once we let go.
	function releaseCreated(keep: string) {
		for (const url of [...created]) if (url !== keep) revoke(url);
	}

	let destroyed = false;
	$effect(() => () => {
		destroyed = true;
		releaseCreated(src);
	});

	// Bumped every time the cropper gets disabled (e.g. its dialog closes). An edit started before
	// that is dropped even if the cropper is enabled again on the same src by the time it ends.
	let editSession = 0;
	$effect.pre(() => {
		if (disabled) {
			editSession++;
			selectionActive = false;
		}
	});

	async function applyEdit(edit: () => Promise<Blob>) {
		if (locked || !naturalSize) return;
		const source = src;
		const session = editSession;
		const previous = { src, ...naturalSize };
		editing = true;
		try {
			const blob = await edit();
			// The caller replaced the image, locked the cropper or unmounted it while this ran.
			if (destroyed || session !== editSession || src !== source) return;
			if (history && history.top !== src) {
				releaseCreated(src);
				history = undefined;
			}
			const url = URL.createObjectURL(blob);
			created.push(url);
			history = { entries: [...undoStack, previous], top: url };
			src = url;
		} finally {
			editing = false;
		}
	}

	function undo() {
		const previous = undoStack.at(-1);
		if (locked || !previous) return;
		revoke(src);
		history = { entries: undoStack.slice(0, -1), top: previous.src };
		src = previous.src;
	}

	const handleTrim = () => applyEdit(() => processImage(src, { ...EDIT_OPTIONS, trim: true }));
	const handleCrop = () =>
		applyEdit(() => cropImage(src, imageCropper().getCropData(), EDIT_OPTIONS));
	const handleRotate = (direction: 'cw' | 'ccw') =>
		applyEdit(() => rotateImage(src, direction, EDIT_OPTIONS));

	const formatSize = (size: Size) => `${size.width} × ${size.height} px`;
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<p class="text-sm" aria-live="polite">
			<span class="text-ink-dim">Current image</span>
			{#if naturalSize}
				<span class="font-medium text-ink tabular-nums">{formatSize(naturalSize)}</span>
				{#if originalSize}
					<span class="text-xs text-ink-dim tabular-nums">
						(original {formatSize(originalSize)})
					</span>
				{/if}
			{/if}
		</p>
		<Button
			variant="outline"
			size="sm"
			title="Undo the last rotate, trim or crop"
			disabled={locked || undoStack.length === 0}
			onclick={undo}
		>
			<PhArrowUUpLeft />
			Undo
		</Button>
	</div>

	<div class="divide-y rounded-lg border bg-surface-1">
		<div class="flex flex-wrap items-center gap-2 px-2 py-1.5" role="group" aria-label="Image">
			<span class="flex w-24 shrink-0 items-center gap-1.5 text-sm whitespace-nowrap text-ink-dim">
				<PhImage class="size-3.5" aria-hidden="true" />
				Image
			</span>
			<div class="flex flex-wrap items-center gap-1">
				<Button
					variant="outline"
					size="icon-sm"
					aria-label="Rotate left"
					title="Rotate left"
					disabled={locked}
					onclick={() => handleRotate('ccw')}
				>
					<PhArrowCounterClockwise />
				</Button>
				<Button
					variant="outline"
					size="icon-sm"
					aria-label="Rotate right"
					title="Rotate right"
					disabled={locked}
					onclick={() => handleRotate('cw')}
				>
					<PhArrowClockwise />
				</Button>
				<Button
					variant="outline"
					size="sm"
					title="Remove white or transparent edges from the whole image"
					disabled={locked}
					onclick={handleTrim}
				>
					<PhFrameCorners />
					Trim edges
				</Button>
			</div>
		</div>
		<div
			class="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5"
			role="group"
			aria-label="Selection"
		>
			<div class="flex flex-wrap items-center gap-2">
				<span
					class="flex w-24 shrink-0 items-center gap-1.5 text-sm whitespace-nowrap text-ink-dim"
				>
					<span
						class="size-3.5 rounded-[2px] border-2 border-dashed border-ink-dim"
						aria-hidden="true"
					></span>
					Selection
				</span>
				<ToggleGroup.Root
					size="sm"
					deselectable
					disabled={locked}
					value={ratioValue}
					onValueChange={(details) => {
						const option = ASPECT_RATIO_OPTIONS.find((o) => o.label === details.value[0]);
						selectionActive = !!option;
						if (option) aspectRatio = option.value;
						else imageCropper().reset();
					}}
				>
					{#each ASPECT_RATIO_OPTIONS as option (option.label)}
						<ToggleGroup.Item value={option.label}>{option.label}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			</div>
			<div class="flex items-center gap-2">
				<span class="text-sm font-medium text-ink tabular-nums" aria-live="polite">
					{cropData ? formatSize(cropData) : ''}
				</span>
				<Button
					variant="outline"
					size="sm"
					title="Cut the image to the selected region"
					disabled={locked || selectionIsWholeImage}
					onclick={handleCrop}
				>
					<PhCrop />
					Crop to selection
				</Button>
			</div>
		</div>
	</div>

	<div class="relative overflow-hidden rounded-lg border bg-well">
		{#if loadFailed}
			<div
				class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-surface-1/95 p-4 text-center"
				role="alert"
			>
				<PhWarning class="size-6 text-danger" aria-hidden="true" />
				<p class="text-sm text-ink">The image could not be loaded.</p>
				<Button variant="outline" size="sm" onclick={retryLoad}>Retry</Button>
			</div>
		{/if}
		<div class="absolute top-2 left-2 z-10" aria-live="polite">
			{#if isZoomed}
				<div
					class="flex items-center gap-1 rounded-md border bg-surface-1/90 py-0.5 ps-2 pe-0.5 text-xs shadow-sm backdrop-blur-sm"
				>
					<PhMagnifyingGlass class="size-3.5 text-ink-dim" aria-hidden="true" />
					<span class="text-ink">
						Zoomed <span class="font-medium tabular-nums">{Math.round(zoom * 100)}%</span>
					</span>
					<Button
						variant="ghost"
						size="sm"
						class="h-6 px-1.5 text-xs"
						onclick={() => imageCropper().setZoom(baseZoom)}
					>
						Reset
					</Button>
				</div>
			{/if}
		</div>
		<ImageCropper.RootProvider value={imageCropper}>
			<ImageCropper.Viewport
				class={[
					'relative mx-auto overflow-hidden bg-surface-2',
					!selectionActive && 'pointer-events-none'
				]}
				style="aspect-ratio: {imageRatio}; width: min(100%, calc(60vh * {imageRatio}))"
			>
				<ImageCropper.Image
					bind:ref={imageEl}
					{src}
					onload={(e) => handleImageLoaded(e.currentTarget as HTMLImageElement)}
					onerror={(e) => handleImageError(e.currentTarget as HTMLImageElement)}
					{alt}
					crossorigin="anonymous"
					class="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
				/>
				<ImageCropper.Selection
					hidden={!selectionActive}
					class="cursor-move border-2 border-dashed border-white/80 [box-shadow:0_0_0_1px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(0_0_0/0.45),0_0_0_9999px_rgb(0_0_0/0.5)] outline-none focus-visible:border-primary data-dragging:cursor-grabbing data-dragging:border-white"
				>
					{#each ImageCropper.handles as position (position)}
						{@const isCorner = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(
							position
						)}
						<ImageCropper.Handle
							{position}
							class="group absolute flex size-5 touch-none items-center justify-center
              data-[position=bottom]:cursor-ns-resize
              data-[position=bottom-left]:cursor-nesw-resize
              data-[position=bottom-right]:cursor-nwse-resize
              data-[position=left]:cursor-ew-resize
              data-[position=right]:cursor-ew-resize
              data-[position=top]:cursor-ns-resize
              data-[position=top-left]:cursor-nwse-resize
              data-[position=top-right]:cursor-nesw-resize"
						>
							{#if isCorner}
								<div
									class="size-2.5 border-white drop-shadow-[0_0_1px_rgb(0_0_0/0.9)] transition-transform
	                  group-hover:scale-110 group-data-[position=bottom-left]:border-b-[3px]
	                  group-data-[position=bottom-left]:border-l-[3px] group-data-[position=bottom-right]:border-r-[3px]
	                  group-data-[position=bottom-right]:border-b-[3px] group-data-[position=top-left]:border-t-[3px]
	                  group-data-[position=top-left]:border-l-[3px] group-data-[position=top-right]:border-t-[3px]
	                  group-data-[position=top-right]:border-r-[3px]"
								></div>
							{:else}
								<div
									class="size-1.5 rounded-full bg-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
								></div>
							{/if}
						</ImageCropper.Handle>
					{/each}
					<ImageCropper.Grid
						axis="horizontal"
						class="pointer-events-none absolute inset-[33.33%_0] border-y border-white/40 opacity-0 transition-opacity data-dragging:opacity-100 data-panning:opacity-100"
					/>
					<ImageCropper.Grid
						axis="vertical"
						class="pointer-events-none absolute inset-[0_33.33%] border-x border-white/40 opacity-0 transition-opacity data-dragging:opacity-100 data-panning:opacity-100"
					/>
				</ImageCropper.Selection>
			</ImageCropper.Viewport>
		</ImageCropper.RootProvider>
	</div>
</div>
