import type { MediaFormModel } from '../../models/forms/media-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';
import { FormFieldController } from './form-field-controller';

export class MediaFormController
{
	private readonly fieldController = new FormFieldController();
	private readonly createElement = editorWp.element.createElement;

	render( { value, onChange }: FormControllerContext<MediaFormModel> ): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__fields' },
			this.fieldController.render( {
				type: 'image',
				label: 'Image',
				value: value.image,
				onChange: ( image ) => onChange( { ...value, image } ),
			} ),
			this.fieldController.render( {
				type: 'file',
				label: 'File',
				value: value.file,
				onChange: ( file ) => onChange( { ...value, file } ),
			} )
		);
	}
}
