import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { CustomFieldModel, CustomFieldType } from '../../models/forms/custom-fields-form-model';
import { FormFieldController } from './form-field-controller';
import { FormFieldService } from '../../services/form-field-service';

interface CustomFieldDefinitionModalProps
{
	field: CustomFieldModel;
	isNew: boolean;
	onSave: ( field: CustomFieldModel ) => void;
	onClose: () => void;
}

export class CustomFieldDefinitionModalController
{
	private readonly fieldService = new FormFieldService();
	private readonly fieldController = new FormFieldController();
	private readonly createElement = editorWp.element.createElement;

	render( props: CustomFieldDefinitionModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( {
		field,
		isNew,
		onSave,
		onClose,
	}: CustomFieldDefinitionModalProps ): WPElement => {
		const [ draft, setDraft ] = editorWp.element.useState<CustomFieldModel>( field );
		const types = this.fieldService.getRepeaterTypes().filter( ( type ) => type.value !== 'repeater' );
		const canSave = Boolean( draft.name.trim() );

		const save = (): void => {
			if ( canSave ) {
				onSave( { ...draft, name: draft.name.trim() } );
			}
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				title: isNew ? 'Create custom field' : 'Edit custom field',
				className: 'ds-custom-blocks-kit-repeater-modal',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-modal-body' },
				this.fieldController.render( {
					type: 'text',
					label: 'Name of field',
					value: draft.name,
					required: true,
					placeholder: 'Field name',
					onChange: ( name ) => setDraft( ( previous ) => ( { ...previous, name } ) ),
				} ),
				this.createElement(
					'label',
					{ className: 'ds-custom-blocks-kit-edit-modal__field' },
					this.createElement( 'span', null, 'Type of field' ),
					this.createElement(
						'select',
						{
							value: draft.type,
							onChange: ( event: Event ) => setDraft( ( previous ) => ( {
								...previous,
								type: ( event.target as HTMLSelectElement ).value as CustomFieldType,
							} ) ),
						},
						...types.map( ( type ) => this.createElement(
							'option',
							{ key: type.value, value: type.value },
							type.label
						) )
					)
				),
				this.createElement(
					'label',
					{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-content-toggle' },
					this.createElement( 'input', {
						type: 'checkbox',
						checked: draft.displayInContentTab,
						onChange: ( event: Event ) => setDraft( ( previous ) => ( {
							...previous,
							displayInContentTab: ( event.target as HTMLInputElement ).checked,
						} ) ),
					} ),
					this.createElement( 'span', null, 'Display in content tab' )
				),
				draft.displayInContentTab && this.createElement(
					'fieldset',
					{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-position' },
					this.createElement( 'legend', null, 'Position in content tab' ),
					this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-position-option' },
						this.createElement( 'input', {
							type: 'radio',
							name: `custom-field-position-${ draft.id }`,
							value: 'above',
							checked: draft.contentPosition === 'above',
							onChange: () => setDraft( ( previous ) => ( { ...previous, contentPosition: 'above' } ) ),
						} ),
						this.createElement( 'span', null, 'Above content' )
					),
					this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-position-option' },
						this.createElement( 'input', {
							type: 'radio',
							name: `custom-field-position-${ draft.id }`,
							value: 'below',
							checked: draft.contentPosition === 'below',
							onChange: () => setDraft( ( previous ) => ( { ...previous, contentPosition: 'below' } ) ),
						} ),
						this.createElement( 'span', null, 'Below content' )
					)
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-edit-modal__repeater-modal-footer' },
					this.createElement(
						'button',
						{ type: 'button', className: 'button button-secondary', onClick: onClose },
						'Cancel'
					),
					this.createElement(
						'button',
						{
							type: 'button',
							className: 'button button-primary',
							disabled: ! canSave,
							onClick: save,
						},
						isNew ? 'Create field' : 'Save field'
					)
				)
			)
		);
	};
}
