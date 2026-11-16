import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { CustomRepeaterModel, RepeaterFieldModel, RepeaterFieldType } from '../../models/forms/repeaters-form-model';
import { PageBlockFormService } from '../../services/page-block-form-service';
import { FormFieldService } from '../../services/form-field-service';
import { FormFieldController } from './form-field-controller';
import { RepeaterController } from './repeater-controller';

interface RepeaterDefinitionModalProps
{
	repeater: CustomRepeaterModel;
	isNew: boolean;
	onSave: ( repeater: CustomRepeaterModel ) => void;
	onClose: () => void;
}

export class RepeaterDefinitionModalController
{
	private readonly service = new PageBlockFormService();
	private readonly fieldService = new FormFieldService();
	private readonly fieldsController = new RepeaterController();
	private readonly fieldController = new FormFieldController();
	private readonly createElement = editorWp.element.createElement;

	render( props: RepeaterDefinitionModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( {
		repeater,
		isNew,
		onSave,
		onClose,
	}: RepeaterDefinitionModalProps ): WPElement => {
		const [ draft, setDraft ] = editorWp.element.useState<CustomRepeaterModel>( repeater );
		const canSave = Boolean( draft.name.trim() )
			&& this.fieldsAreValid( draft.fields );

		const save = (): void => {
			if ( ! canSave ) {
				return;
			}

			onSave( {
				...draft,
				name: draft.name.trim(),
				fields: this.normalizeFields( draft.fields ),
			} );
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				title: isNew ? 'Create repeater' : 'Edit repeater',
				className: 'ds-custom-blocks-kit-repeater-modal',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-modal-body' },
				this.fieldController.render( {
					type: 'text',
					label: 'Name',
					value: draft.name,
					required: true,
					placeholder: 'Repeater name',
					onChange: ( name ) => setDraft( ( previous ) => ( { ...previous, name } ) ),
				} ),
				this.fieldsController.render<RepeaterFieldModel>( {
					title: 'Fields',
					itemLabel: 'Field',
					addLabel: 'Add field',
					emptyMessage: 'No fields added yet.',
					items: draft.fields,
					createItem: () => this.service.createRepeaterField(),
					onChange: ( fields ) => setDraft( ( previous ) => ( { ...previous, fields } ) ),
					renderFields: ( field, onChange ) => this.renderField( field, onChange ),
				} ),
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
						isNew ? 'Create repeater' : 'Save repeater'
					)
				)
			)
		);
	};

	private renderField(
		field: RepeaterFieldModel,
		onChange: ( field: RepeaterFieldModel ) => void
	): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__repeater-field-inputs' },
			this.fieldController.render( {
				type: 'text',
				label: 'Name of field',
				value: field.name,
				required: true,
				onChange: ( name ) => onChange( { ...field, name } ),
			} ),
			this.createElement(
				'label',
				{ className: 'ds-custom-blocks-kit-edit-modal__field' },
				this.createElement( 'span', null, 'Type of field' ),
				this.createElement(
					'select',
					{
						value: field.type,
						onChange: ( event: Event ) => {
							const type = ( event.target as HTMLSelectElement ).value as RepeaterFieldType;

							onChange( {
								...field,
								type,
								...( type === 'repeater' ? { fields: field.fields ?? [] } : { fields: undefined } ),
							} );
						},
					},
					...this.fieldService.getRepeaterTypes().map( ( type ) => this.createElement(
						'option',
						{ key: type.value, value: type.value },
						type.label
					) )
				)
			),
			field.type === 'repeater' && this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__nested-repeater-definition' },
				this.fieldsController.render<RepeaterFieldModel>( {
					title: field.name.trim() ? `${ field.name.trim() } fields` : 'Nested repeater fields',
					itemLabel: 'Field',
					addLabel: 'Add field',
					emptyMessage: 'No nested fields added yet.',
					items: field.fields ?? [],
					createItem: () => this.service.createRepeaterField(),
					onChange: ( fields ) => onChange( { ...field, fields } ),
					renderFields: ( nestedField, updateField ) => this.renderField( nestedField, updateField ),
				} )
			)
		);
	}

	private fieldsAreValid( fields: RepeaterFieldModel[] ): boolean
	{
		return fields.every( ( field ) => Boolean( field.name.trim() )
			&& ( field.type !== 'repeater' || this.fieldsAreValid( field.fields ?? [] ) ) );
	}

	private normalizeFields( fields: RepeaterFieldModel[] ): RepeaterFieldModel[]
	{
		return fields.map( ( field ) => ( {
			...field,
			name: field.name.trim(),
			...( field.type === 'repeater'
				? { fields: this.normalizeFields( field.fields ?? [] ) }
				: { fields: undefined } ),
		} ) );
	}
}
