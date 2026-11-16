import type { CustomFieldModel } from '../../models/forms/custom-fields-form-model';
import type { FormFieldValue } from '../../models/forms/form-field-model';
import type { MediaItemModel } from '../../models/forms/media-form-model';
import type { ObjectReferenceModel } from '../../models/object-selector-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';
import { FormFieldController } from './form-field-controller';
import { ObjectSelectorFieldController } from './object-selector-field-controller';

export class CustomFieldInputController
{
	private readonly fieldController = new FormFieldController();
	private readonly objectSelectorController = new ObjectSelectorFieldController();

	render(
		field: CustomFieldModel,
		value: FormFieldValue,
		onChange: ( value: FormFieldValue ) => void
	): WPElement
	{
		if ( field.type === 'object-selector' ) {
			return this.objectSelectorController.render( {
				label: field.name,
				value: this.objectReferenceValue( value ),
				onChange,
			} );
		}

		if ( field.type === 'image' || field.type === 'file' ) {
			return this.fieldController.render( {
				type: field.type,
				label: field.name,
				value: this.mediaValue( value ),
				onChange,
			} );
		}

		return this.fieldController.render( {
			type: field.type,
			label: field.name,
			value: typeof value === 'string' ? value : '',
			onChange,
		} );
	}

	private objectReferenceValue( value: FormFieldValue ): ObjectReferenceModel | null
	{
		if ( value === null || typeof value !== 'object' || 'url' in value || 'title' in value ) {
			return null;
		}

		const candidate = value as Partial<ObjectReferenceModel>;
		const id = Number( candidate.id );

		return id > 0 && ( candidate.type === 'post' || candidate.type === 'taxonomy' )
			? { id, type: candidate.type }
			: null;
	}

	private mediaValue( value: FormFieldValue ): MediaItemModel | null
	{
		if ( value === null || typeof value !== 'object' || ! ( 'url' in value ) ) {
			return null;
		}

		const candidate = value as Partial<MediaItemModel>;

		return typeof candidate.id === 'number'
			&& typeof candidate.url === 'string'
			&& typeof candidate.title === 'string'
			? { id: candidate.id, url: candidate.url, title: candidate.title }
			: null;
	}
}
