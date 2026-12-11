import type { UseImageCropperProps, UseImageCropperReturn } from '@ark-ui/svelte/image-cropper';
import type { ProcessImageOptions } from '#lib/utils/image-processing';

export type ImageCropperCropData = ReturnType<ReturnType<UseImageCropperReturn>['getCropData']>;

export interface ImageCropperProps extends UseImageCropperProps {
	/** Bindable: Trim, Crop, Rotate and Undo replace it with an object URL of the edited image */
	src: string;
	alt?: string;
	/** Bindable, read-only: natural size of the current image; undefined if it failed to load */
	imageSize?: { width: number; height: number };
	/** Bindable, read-only: true while an edit runs or a new image is loading */
	busy?: boolean;
	/** Locks Rotate, Trim, Crop and Undo (e.g. while the parent is saving) */
	disabled?: boolean;
	getCroppedImage?: ReturnType<UseImageCropperReturn>['getCroppedImage'];
	getCropData?: ReturnType<UseImageCropperReturn>['getCropData'];
	/** Bindable: returns a processed (cropped + resized + converted) Blob in one call */
	getProcessedImage?: (opts?: ProcessImageOptions) => Promise<Blob>;
}
