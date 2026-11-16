import type { CustomisationsFormModel } from '../../models/forms/customisations-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';
import { ColorFieldController } from './color-field-controller';
import { FormFieldController } from './form-field-controller';

export class CustomisationsFormController
{
	private readonly createElement = editorWp.element.createElement;
	private readonly colorFieldController = new ColorFieldController();
	private readonly fieldController = new FormFieldController();

	render( { value, onChange }: FormControllerContext<CustomisationsFormModel> ): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__customisation-sections' },
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-edit-modal__customisation-section' },
				this.createElement( 'h3', null, 'Colors' ),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-edit-modal__color-fields' },
					this.colorFieldController.render( {
						label: 'Background color',
						value: value.backgroundColor,
						onChange: ( backgroundColor ) => onChange( { ...value, backgroundColor } ),
					} ),
					this.colorFieldController.render( {
						label: 'Text color',
						value: value.textColor,
						onChange: ( textColor ) => onChange( { ...value, textColor } ),
					} )
				)
			),
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-edit-modal__customisation-section' },
				this.createElement( 'h3', null, 'Custom code' ),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-edit-modal__fields' },
					this.fieldController.render( {
						type: 'text',
						label: 'Custom class name',
						value: value.customClassName,
						onChange: ( customClassName ) => onChange( { ...value, customClassName } ),
					} ),
					this.fieldController.render( {
						type: 'textarea',
						label: 'Custom CSS',
						value: value.customCss,
						rows: 7,
						code: true,
						onChange: ( customCss ) => onChange( { ...value, customCss } ),
					} ),
					this.fieldController.render( {
						type: 'textarea',
						label: 'Custom JS',
						value: value.customJs,
						rows: 7,
						code: true,
						onChange: ( customJs ) => onChange( { ...value, customJs } ),
					} )
				)
			)
		);
	}
}
