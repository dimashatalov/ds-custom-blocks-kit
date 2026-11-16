import type { ContentFormModel } from './forms/content-form-model';
import type { ButtonsFormModel } from './forms/buttons-form-model';
import type { CustomisationsFormModel } from './forms/customisations-form-model';
import type { CustomFieldsFormModel } from './forms/custom-fields-form-model';
import type { MediaFormModel } from './forms/media-form-model';
import type { RepeatersFormModel } from './forms/repeaters-form-model';
import type { SettingsFormModel } from './forms/settings-form-model';
import type { RepeaterFieldType } from './forms/form-field-model';

export interface TemplateImageModel
{
	url: string;
	path: string;
	fileName: string;
	mimeType: string;
}

export interface PageBlockFormModel
{
	content: ContentFormModel;
	repeaters: RepeatersFormModel;
	customFields: CustomFieldsFormModel;
	buttons: ButtonsFormModel;
	media: MediaFormModel;
	customisations: CustomisationsFormModel;
	settings: SettingsFormModel;
}

export type PageBlockFormTabId = keyof PageBlockFormModel;

export interface PageBlockFormTabModel
{
	id: PageBlockFormTabId;
	label: string;
	visible: boolean;
	enabled: boolean;
}

export interface PageBlockTemplateModel
{
	id: string;
	label: string;
	categoryId: number | null;
	categoryName: string;
	slug: string;
	status: 'active' | 'disabled';
	payload: PageBlockTemplatePayloadModel;
}

export interface PageBlockFieldDefinitionModel
{
	id: string;
	tabId: PageBlockFormTabId;
	label: string;
	type: RepeaterFieldType | 'url' | 'color' | 'select' | 'repeater';
	settings?: Record<string, unknown>;
	fields?: PageBlockChildFieldDefinitionModel[];
	displayInContentTab?: boolean;
	contentPosition?: 'above' | 'below';
}

export interface PageBlockChildFieldDefinitionModel
{
	id: string;
	label: string;
	type: RepeaterFieldType | 'url' | 'select';
	settings?: Record<string, unknown>;
	fields?: PageBlockChildFieldDefinitionModel[];
}

export interface PageBlockTemplatePayloadModel
{
	schemaVersion: 1;
	templateImage?: TemplateImageModel | null;
	definition: {
		tabs: PageBlockFormTabModel[];
		fields: PageBlockFieldDefinitionModel[];
	};
	values: {
		fields: Record<string, unknown>;
	};
}

export interface FormControllerContext<T>
{
	value: T;
	onChange: ( value: T ) => void;
}
