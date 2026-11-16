import type { ButtonFormModel, ButtonsFormModel } from '../../models/forms/buttons-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';
import { PageBlockFormService } from '../../services/page-block-form-service';
import { FormFieldController } from './form-field-controller';
import { RepeaterController } from './repeater-controller';

export class ButtonsFormController
{
	private readonly service = new PageBlockFormService();
	private readonly fieldController = new FormFieldController();
	private readonly repeaterController = new RepeaterController();
	private readonly createElement = editorWp.element.createElement;

	render( { value, onChange }: FormControllerContext<ButtonsFormModel> ): WPElement
	{
		return this.repeaterController.render<ButtonFormModel>( {
			title: 'Buttons',
			itemLabel: 'Button',
			addLabel: 'Add button',
			emptyMessage: 'No buttons added yet.',
			items: value.buttons,
			createItem: () => this.service.createButton(),
			getCollapsedLabel: ( button ) => button.label,
			onChange: ( buttons ) => onChange( { ...value, buttons } ),
			renderFields: ( button, updateButton ) => this.renderButton( button, updateButton ),
		} );
	}

	private renderButton(
		button: ButtonFormModel,
		onChange: ( button: ButtonFormModel ) => void
	): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__button-fields' },
			this.createElement(
				'label',
				{ className: 'ds-custom-blocks-kit-edit-modal__field' },
				this.createElement( 'span', null, 'Template' ),
				this.createElement(
					'select',
					{
						value: button.template,
						onChange: ( event: Event ) => onChange( {
							...button,
							template: ( event.target as HTMLSelectElement ).value,
						} ),
					},
					this.createElement( 'option', { value: 'primary' }, 'Primary' ),
					this.createElement( 'option', { value: 'secondary' }, 'Secondary' ),
					this.createElement( 'option', { value: 'text' }, 'Text link' )
				)
			),
			this.fieldController.render( {
				type: 'text',
				label: 'Label',
				value: button.label,
				onChange: ( label ) => onChange( { ...button, label } ),
			} ),
			this.fieldController.render( {
				type: 'url',
				label: 'URL',
				value: button.url,
				placeholder: 'https://',
				onChange: ( url ) => onChange( { ...button, url } ),
			} )
		);
	}
}
