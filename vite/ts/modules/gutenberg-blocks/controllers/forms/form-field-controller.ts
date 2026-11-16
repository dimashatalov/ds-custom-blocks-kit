import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { FormFieldModel, MediaFieldModel, StringFieldModel } from '../../models/forms/form-field-model';
import { MediaFieldController } from './media-field-controller';
import { VisualEditorController } from './visual-editor-controller';

export class FormFieldController
{
	private readonly visualEditorController = new VisualEditorController();
	private readonly mediaFieldController = new MediaFieldController();
	private readonly createElement = editorWp.element.createElement;

	render( field: FormFieldModel ): WPElement
	{
		if ( this.isMediaField( field ) ) {
			return this.mediaFieldController.render( field );
		}

		if ( field.type === 'visual-editor' ) {
			return this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__field' },
				this.createElement( 'span', null, field.label ),
				this.visualEditorController.render( {
					label: field.label,
					value: field.value,
					onChange: field.onChange,
				} )
			);
		}

		return this.renderInput( field );
	}

	private isMediaField( field: FormFieldModel ): field is MediaFieldModel
	{
		return field.type === 'image' || field.type === 'file';
	}

	private renderInput( field: StringFieldModel ): WPElement
	{
		return this.createElement(
			'label',
			{ className: 'ds-custom-blocks-kit-edit-modal__field' },
			this.createElement( 'span', null, field.label ),
			field.type === 'textarea'
				? this.createElement( 'textarea', {
					rows: field.rows ?? 5,
					className: field.code ? 'ds-custom-blocks-kit-edit-modal__code' : undefined,
					value: field.value,
					placeholder: field.placeholder,
					required: field.required,
					spellCheck: ! field.code,
					onChange: ( event: Event ) => field.onChange( ( event.target as HTMLTextAreaElement ).value ),
				} )
				: this.createElement( 'input', {
					type: field.type,
					value: field.value,
					placeholder: field.placeholder,
					maxLength: field.maxLength,
					required: field.required,
					onChange: ( event: Event ) => field.onChange( ( event.target as HTMLInputElement ).value ),
				} )
		);
	}
}
