// Reexport your entry components here
export * as AppShell from './components/app-shell';

export { default as Avatar } from './components/avatar/avatar.svelte';
export type { AvatarProps, AvatarSize } from './components/avatar/avatar.types';

export { default as Badge } from './components/badge/badge.svelte';
export type { BadgeProps, BadgeVariant, BadgeColor } from './components/badge/types';

export { default as Button } from './components/button/button.svelte';
export { default as LinkButton } from './components/button/link-button.svelte';

export * as Card from './components/card';

export * as Collapsible from './components/collapsible';

export * as HoverCard from './components/hover-card';

export * as ScrollArea from './components/scroll-area';

export {
	loadImage,
	fileToDataUrl,
	cropImage,
	processImage,
	rotateImage,
	fitWithin
} from './utils/image-processing';
export type { ProcessImageOptions, CropRegion } from './utils/image-processing';

export { downloadBlob } from './utils/download';

export * as Carousel from './components/carousel';

export { default as Checkbox } from './components/checkbox/checkbox.svelte';
export { default as CheckboxGroup } from './components/checkbox/checkbox-group.svelte';

export { default as Combobox } from './components/combobox/combobox.svelte';

export { default as DateField } from './components/date-field/date-field.svelte';
export type { DateFieldProps } from './components/date-field/types';

export { default as DateRangeField } from './components/date-range-field/date-range-field.svelte';
export type { DateRangeFieldProps } from './components/date-range-field/types';

export { default as DateInput } from './components/date-input/date-input.svelte';
export type {
	DateInputProps,
	DateInputValue,
	DateValue as DateInputDateValue
} from './components/date-input/types';
export { toDateValue, dateValueToString, dateValueToDate } from './utils/date';

export { default as DatePicker } from './components/date-picker/date-picker.svelte';
export type { DatePickerProps } from './components/date-picker/types';

export * as Dialog from './components/dialog';
export { default as AlertDialog } from './components/dialog/alert-dialog.svelte';
export type { AlertDialogProps } from './components/dialog/dialog.types';

// DataTable / VirtualDataTable are intentionally NOT re-exported here — they pull in the
// @tanstack/svelte-table peer dep for every consumer. Import them from the subpath exports:
//   import * as DataTable from 'compote-ui/data-table';
//   import * as VirtualDataTable from 'compote-ui/data-table/virtual';

export * as Drawer from './components/drawer';

export { default as FileUploadDropzone } from './components/file-upload/file-upload-dropzone.svelte';
export { default as FileUpload } from './components/file-upload/file-upload.svelte';
export type {
	FileUploadProps,
	FileUploadFileChangeDetails,
	FileType
} from './components/file-upload/types';

export { default as ImageCropper } from './components/image-cropper/image-cropper.svelte';
export type { ImageCropperProps, ImageCropperCropData } from './components/image-cropper/types';

export { default as ImageCropDialog } from './components/image-crop-dialog/image-crop-dialog.svelte';
export type { ImageCropDialogProps } from './components/image-crop-dialog/types';

export { default as ImageUpload } from './components/image-upload/image-upload.svelte';
export type { ImageUploadProps, ImageUploadShape } from './components/image-upload/types';

export { default as JsonTreeView } from './components/json-tree-view/json-tree-view.svelte';

export * as Listbox from './components/listbox';

export { default as NumberInput } from './components/number-input/number-input.svelte';
export type { NumberInputProps } from './components/number-input/types';

export { default as PasswordInput } from './components/password-input/password-input.svelte';
export type { PasswordInputProps } from './components/password-input/types';

export { default as PhoneInput } from './components/phone-input/phone-input.svelte';
export type { PhoneInputProps, ParsedPhone } from './components/phone-input/types';

export * as Popover from './components/popover';

export { default as ProgressLinear } from './components/progress/progress-linear.svelte';
export { default as ProgressCircular } from './components/progress/progress-circular.svelte';
export type {
	ProgressLinearProps,
	ProgressCircularProps,
	ProgressSize,
	ProgressVariant
} from './components/progress/types';

export { default as QrCode } from './components/qr-code/qr-code.svelte';

export { default as Select } from './components/select/select.svelte';

export { default as Splitter } from './components/splitter/splitter.svelte';

export type { SplitterPanelConfig, SplitterProps } from './components/splitter/types';

export { default as Switch } from './components/switch/switch.svelte';

export * as Table from './components/table';

export * as Tabs from './components/tabs';
export { defineTab, type TabDef } from './components/tabs/types';
export {
	default as AsyncBoundary,
	type AsyncBoundaryProps
} from './components/async-boundary.svelte';

export { default as TagsInput } from './components/tags-input/tags-input.svelte';
export type { TagsInputProps } from './components/tags-input/types';

export * as Toast from './components/toast';
export { toast } from './components/toast';
export type { ToastOptions, ToastType } from './components/toast';
export { createToaster } from '@ark-ui/svelte/toast';
export type { CreateToasterReturn } from '@ark-ui/svelte/toast';

export { default as Toggle } from './components/toggle/toggle.svelte';
export type { ToggleProps, ToggleSize } from './components/toggle/types';

export * as ToggleGroup from './components/toggle-group';

export * as Menu from './components/menu';

export * as NavRail from './components/nav-rail';

export * as Tooltip from './components/tooltip';

export * as Field from './components/field';

export * as Fieldset from './components/fieldset';

export { default as TreeView } from './components/tree-view/tree-view.svelte';

export { LocaleProvider, useLocaleContext } from '@ark-ui/svelte/locale';
export { getLocalTimeZone, parseAbsolute, parseDateTime } from '@internationalized/date';
export type { DateValue } from '@internationalized/date';

export { Portal } from '@ark-ui/svelte/portal';
export type { PortalProps } from '@ark-ui/svelte/portal';

export { FormatByte, FormatNumber, FormatRelativeTime, FormatTime } from '@ark-ui/svelte/format';
export type {
	FormatByteProps,
	FormatNumberProps,
	FormatRelativeTimeProps,
	FormatTimeProps
} from '@ark-ui/svelte/format';

export { createListCollection, createTreeCollection } from './utils/collections';
export type { ListItem, TreeItem } from './utils/collections';
export type { ListCollection, TreeCollection } from '@ark-ui/svelte/collection';

export { PersistedState, Debounced } from 'runed';

export { cn } from 'tailwind-variants';
