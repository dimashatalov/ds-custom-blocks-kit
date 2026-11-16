import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { CustomFieldModel, CustomFieldsFormModel } from '../../models/forms/custom-fields-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { PageBlockFormService } from '../../services/page-block-form-service';
import { RepeaterRowService } from '../../services/repeater-row-service';
import { CustomFieldDefinitionModalController } from './custom-field-definition-modal-controller';
import { CustomFieldInputController } from './custom-field-input-controller';

export class CustomFieldsFormController
{
	private readonly formService = new PageBlockFormService();
	private readonly rowService = new RepeaterRowService();
	private readonly definitionModalController = new CustomFieldDefinitionModalController();
	private readonly inputController = new CustomFieldInputController();
	private readonly createElement = editorWp.element.createElement;

	render( props: FormControllerContext<CustomFieldsFormModel> ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { value, onChange }: FormControllerContext<CustomFieldsFormModel> ): WPElement => {
		const [ editor, setEditor ] = editorWp.element.useState<CustomFieldModel | null>( null );

		const saveDefinition = ( updated: CustomFieldModel ): void => {
			const fields = value.fields.some( ( field ) => field.id === updated.id )
				? value.fields.map( ( field ) => field.id === updated.id ? updated : field )
				: [ ...value.fields, updated ];
			const row = this.rowService.reconcileRows(
				value.fields,
				fields,
				[ { id: 'custom-fields', values: value.values } ]
			)[ 0 ];

			onChange( {
				fields,
				values: row?.values as CustomFieldsFormModel['values'] ?? {},
			} );
			setEditor( null );
		};

		const removeField = ( field: CustomFieldModel ): void => {
			const values = { ...value.values };
			delete values[ field.id ];

			onChange( {
				fields: value.fields.filter( ( item ) => item.id !== field.id ),
				values,
			} );
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__custom-fields-tab' },
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-create' },
				this.createElement(
					'button',
					{
						type: 'button',
						className: 'button button-secondary',
						onClick: () => setEditor( this.formService.createCustomField() ),
					},
					'Create custom field'
				)
			),
			value.fields.length === 0
				? this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-edit-modal__empty' },
					'No custom fields created yet.'
				)
				: this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-list' },
					...value.fields.map( ( field ) => this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-row', key: field.id },
						this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-value' },
							field.displayInContentTab
								? this.createElement(
									'div',
									null,
									this.createElement( 'strong', { className: 'ds-custom-blocks-kit-edit-modal__custom-field-label' }, field.name ),
									this.createElement(
										'p',
										{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-placement' },
										`Displayed ${ field.contentPosition } the Content editor.`
									)
								)
								: this.inputController.render( field, value.values[ field.id ] ?? null, ( fieldValue ) => onChange( {
									...value,
									values: { ...value.values, [ field.id ]: fieldValue },
								} ) )
						),
						this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__custom-field-actions' },
							this.createElement(
								'button',
								{
									type: 'button',
									className: 'button button-small',
									'aria-label': `Edit custom field ${ field.name }`,
									onClick: () => setEditor( field ),
								},
								'Edit'
							),
							this.createElement(
								'button',
								{
									type: 'button',
									className: 'button button-small button-link-delete',
									'aria-label': `Delete custom field ${ field.name }`,
									onClick: () => removeField( field ),
								},
								'Delete'
							)
						)
					) )
				),
			editor && this.definitionModalController.render( {
				field: editor,
				isNew: ! value.fields.some( ( field ) => field.id === editor.id ),
				onSave: saveDefinition,
				onClose: () => setEditor( null ),
			} )
		);
	};
}
