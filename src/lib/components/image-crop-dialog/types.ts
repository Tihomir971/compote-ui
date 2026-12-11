import type { ProcessImageOptions } from '#lib/utils/image-processing';

export interface ImageCropDialogProps {
	/** Controls dialog open state */
	open: boolean;
	/** Source image (data URL, blob URL, or regular URL) */
	imageSrc: string;
	/** Called with the processed Blob (after any Trim/Crop edits) on Save */
	onConfirm: (blob: Blob) => void;
	/** Called when the user cancels (Cancel button or clicking outside/Escape) */
	onCancel: () => void;
	/** Dialog title */
	title?: string;
	/** Dialog description */
	description?: string;
	/** Default aspect ratio for the cropper (undefined = free) */
	aspectRatio?: number;
	/** Resize/format options applied once on Save */
	processOptions?: ProcessImageOptions;
	/** Label for the Save button (default: 'Save') */
	confirmLabel?: string;
}
