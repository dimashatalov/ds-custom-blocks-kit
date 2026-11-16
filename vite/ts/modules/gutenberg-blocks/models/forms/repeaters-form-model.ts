import type { RepeaterItemModel } from '../repeater-model';
import type { FormFieldValue, RepeaterFieldType } from './form-field-model';

export type { RepeaterFieldType } from './form-field-model';

export type RepeaterFieldValue = FormFieldValue | RepeaterRowModel[];

export interface RepeaterRowModel extends RepeaterItemModel
{
	values: Record<string, RepeaterFieldValue>;
}

export interface RepeaterFieldModel extends RepeaterItemModel
{
	name: string;
	type: RepeaterFieldType;
	fields?: RepeaterFieldModel[];
}

export interface CustomRepeaterModel extends RepeaterItemModel
{
	name: string;
	fields: RepeaterFieldModel[];
	rows: RepeaterRowModel[];
}

export interface RepeatersFormModel
{
	repeaters: CustomRepeaterModel[];
}
