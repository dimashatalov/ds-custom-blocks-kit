import type { FormFieldValue, RepeaterFieldType } from './form-field-model';
import type { RepeaterItemModel } from '../repeater-model';

export type CustomFieldType = Exclude<RepeaterFieldType, 'repeater'>;

export interface CustomFieldModel extends RepeaterItemModel
{
	name: string;
	type: CustomFieldType;
	displayInContentTab: boolean;
	contentPosition: 'above' | 'below';
}

export interface CustomFieldsFormModel
{
	fields: CustomFieldModel[];
	values: Record<string, FormFieldValue>;
}
