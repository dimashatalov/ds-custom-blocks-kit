import type { ContentFormModel } from '../../models/forms/content-form-model';
import type { CustomFieldModel, CustomFieldsFormModel } from '../../models/forms/custom-fields-form-model';
import type { FormFieldValue } from '../../models/forms/form-field-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';
import { CustomFieldInputController } from './custom-field-input-controller';
import { FormFieldController } from './form-field-controller';

interface ContentFormProps extends FormControllerContext<ContentFormModel>
{
	customFields: CustomFieldModel[];
	customValues: CustomFieldsFormModel['values'];
	onCustomValueChange: ( id: string, value: FormFieldValue ) => void;
}

export class ContentFormController
{
	private readonly fieldController = new FormFieldController();
	private readonly customFieldInputController = new CustomFieldInputController();
	private readonly createElement = editorWp.element.createElement;

	render( props: ContentFormProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( {
		value,
		onChange,
		customFields,
		customValues,
		onCustomValueChange,
	}: ContentFormProps ): WPElement => {
		const renderCustomField = ( field: CustomFieldModel ): WPElement => this.customFieldInputController.render(
			field,
			customValues[ field.id ] ?? null,
			( updated ) => onCustomValueChange( field.id, updated )
		);
		const aboveContent = customFields
			.filter( ( field ) => field.displayInContentTab && field.contentPosition === 'above' )
			.map( renderCustomField );
		const belowContent = customFields
			.filter( ( field ) => field.displayInContentTab && field.contentPosition === 'below' )
			.map( renderCustomField );

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__fields' },
			...aboveContent,
			this.fieldController.render( {
				type: 'visual-editor',
				label: 'Content',
				value: value.content,
				onChange: ( content ) => onChange( { ...value, content } ),
			} ),
			...belowContent
		);
	};
}
