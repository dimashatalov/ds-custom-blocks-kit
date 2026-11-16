import type { FormFieldValue, RepeaterFieldType, RepeaterFieldTypeDefinition } from '../models/forms/form-field-model';

export class FormFieldService
{
	private readonly repeaterTypes: RepeaterFieldTypeDefinition[] = [
		{ value: 'text', label: 'Text', valueKind: 'string', wide: false },
		{ value: 'textarea', label: 'Textarea', valueKind: 'string', wide: true },
		{ value: 'visual-editor', label: 'Visual editor', valueKind: 'string', wide: true },
		{ value: 'image', label: 'Image', valueKind: 'media', wide: false },
		{ value: 'file', label: 'File', valueKind: 'media', wide: false },
		{ value: 'object-selector', label: 'Post/Page/Taxonomy', valueKind: 'object', wide: true },
		{ value: 'repeater', label: 'Repeater/List', valueKind: 'repeater', wide: true },
	];

	getRepeaterTypes(): RepeaterFieldTypeDefinition[]
	{
		return this.repeaterTypes;
	}

	isTextType( type: RepeaterFieldType ): boolean
	{
		return this.getDefinition( type ).valueKind === 'string';
	}

	isWide( type: RepeaterFieldType ): boolean
	{
		return this.getDefinition( type ).wide;
	}

	isMediaType( type: RepeaterFieldType ): boolean
	{
		return this.getDefinition( type ).valueKind === 'media';
	}

	isRepeaterType( type: RepeaterFieldType ): boolean
	{
		return this.getDefinition( type ).valueKind === 'repeater';
	}

	isObjectType( type: RepeaterFieldType ): boolean
	{
		return this.getDefinition( type ).valueKind === 'object';
	}

	defaultValue( type: RepeaterFieldType ): FormFieldValue | []
	{
		if ( this.isTextType( type ) ) {
			return '';
		}

		return this.isRepeaterType( type ) ? [] : null;
	}

	private getDefinition( type: RepeaterFieldType ): RepeaterFieldTypeDefinition
	{
		return this.repeaterTypes.find( ( definition ) => definition.value === type ) ?? this.repeaterTypes[ 0 ];
	}
}
