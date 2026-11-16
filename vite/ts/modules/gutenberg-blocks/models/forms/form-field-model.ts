import type { MediaItemModel } from './media-form-model';
import type { ObjectReferenceModel } from '../object-selector-model';

export type StringFieldType = 'text' | 'url' | 'textarea' | 'visual-editor';
export type MediaFieldType = 'image' | 'file';
export type RepeaterFieldType = Exclude<StringFieldType, 'url'> | MediaFieldType | 'object-selector' | 'repeater';
export type FormFieldValue = string | MediaItemModel | ObjectReferenceModel | null;

export interface RepeaterFieldTypeDefinition
{
	value: RepeaterFieldType;
	label: string;
	valueKind: 'string' | 'media' | 'object' | 'repeater';
	wide: boolean;
}

export interface StringFieldModel
{
	type: StringFieldType;
	label: string;
	value: string;
	onChange: ( value: string ) => void;
	placeholder?: string;
	maxLength?: number;
	rows?: number;
	code?: boolean;
	required?: boolean;
}

export interface MediaFieldModel
{
	type: MediaFieldType;
	label: string;
	value: MediaItemModel | null;
	onChange: ( value: MediaItemModel | null ) => void;
}

export type FormFieldModel = StringFieldModel | MediaFieldModel;
