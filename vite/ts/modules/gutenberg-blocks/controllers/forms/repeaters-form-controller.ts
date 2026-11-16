import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { MediaItemModel } from '../../models/forms/media-form-model';
import type { ObjectReferenceModel } from '../../models/object-selector-model';
import type {
	CustomRepeaterModel,
	RepeaterFieldModel,
	RepeaterFieldValue,
	RepeatersFormModel,
	RepeaterRowModel,
} from '../../models/forms/repeaters-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { PageBlockFormService } from '../../services/page-block-form-service';
import { RepeaterService } from '../../services/repeater-service';
import { RepeaterRowService } from '../../services/repeater-row-service';
import { FormFieldService } from '../../services/form-field-service';
import { FormFieldController } from './form-field-controller';
import { ObjectSelectorFieldController } from './object-selector-field-controller';
import { RepeaterDefinitionModalController } from './repeater-definition-modal-controller';
import { RepeaterController } from './repeater-controller';

export class RepeatersFormController
{
	private readonly formService = new PageBlockFormService();
	private readonly repeaterService = new RepeaterService();
	private readonly rowService = new RepeaterRowService();
	private readonly fieldService = new FormFieldService();
	private readonly rowController = new RepeaterController();
	private readonly fieldController = new FormFieldController();
	private readonly objectSelectorController = new ObjectSelectorFieldController();
	private readonly definitionModalController = new RepeaterDefinitionModalController();
	private readonly createElement = editorWp.element.createElement;

	render( props: FormControllerContext<RepeatersFormModel> ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { value, onChange }: FormControllerContext<RepeatersFormModel> ): WPElement => {
		const [ editor, setEditor ] = editorWp.element.useState<CustomRepeaterModel | null>( null );

		const updateRepeater = ( updated: CustomRepeaterModel ): void => {
			onChange( {
				repeaters: this.repeaterService.replace( value.repeaters, updated ),
			} );
		};

		const saveDefinition = ( updated: CustomRepeaterModel ): void => {
			const existing = value.repeaters.find( ( repeater ) => repeater.id === updated.id );
			const next = existing
				? {
					...updated,
					rows: this.rowService.reconcileRows( existing.fields, updated.fields, existing.rows ),
				}
				: updated;

			onChange( {
				repeaters: existing
					? this.repeaterService.replace( value.repeaters, next )
					: this.repeaterService.add( value.repeaters, () => next ),
			} );
			setEditor( null );
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__repeaters-tab' },
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-create' },
				this.createElement(
					'button',
					{
						type: 'button',
						className: 'button button-secondary',
						onClick: () => setEditor( this.formService.createRepeater( '' ) ),
					},
					'Create repeater'
				)
			),
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-groups' },
				value.repeaters.length === 0
					? this.createElement(
						'p',
						{ className: 'ds-custom-blocks-kit-edit-modal__empty' },
						'No repeaters created yet.'
					)
					: value.repeaters.map( ( repeater ) => this.createElement(
						'section',
						{ className: 'ds-custom-blocks-kit-edit-modal__repeater-group', key: repeater.id },
						this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__repeater-group-header' },
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-edit-modal__repeater-group-title' },
								this.createElement( 'h3', null, repeater.name ),
								this.createElement(
									'span',
									null,
									`${ repeater.fields.length } ${ repeater.fields.length === 1 ? 'field' : 'fields' }`
								)
							),
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-edit-modal__repeater-group-actions' },
								this.createElement(
									'button',
									{
										type: 'button',
										className: 'button button-secondary',
										'aria-label': `Edit repeater ${ repeater.name }`,
										onClick: () => setEditor( repeater ),
									},
									this.createElement( 'span', { 'aria-hidden': true }, '✎ ' ),
									'Edit'
								),
								this.createElement(
									'button',
									{
										type: 'button',
										className: 'ds-custom-blocks-kit-edit-modal__repeater-delete',
										'aria-label': `Delete repeater ${ repeater.name }`,
										onClick: () => onChange( {
											repeaters: this.repeaterService.remove( value.repeaters, repeater.id ),
										} ),
									},
									'Delete repeater'
								)
							)
						),
						this.rowController.render<RepeaterRowModel>( {
							title: 'Rows',
							itemLabel: 'Row',
							addLabel: 'Add row',
							emptyMessage: 'No rows added yet.',
							items: repeater.rows,
							createItem: () => this.formService.createRepeaterRow( repeater.fields ),
							getCollapsedLabel: ( row ) => this.collapsedRowLabel( repeater.fields, row ),
							onChange: ( rows ) => updateRepeater( { ...repeater, rows } ),
							renderFields: repeater.fields.length
								? ( row, updateRow ) => this.renderRowFields( repeater.fields, row, updateRow )
								: undefined,
							reorderable: true,
						} )
					) )
			),
			editor && this.definitionModalController.render( {
				repeater: editor,
				isNew: ! value.repeaters.some( ( repeater ) => repeater.id === editor.id ),
				onSave: saveDefinition,
				onClose: () => setEditor( null ),
			} )
		);
	};

	private renderRowFields(
		fields: RepeaterFieldModel[],
		row: RepeaterRowModel,
		onChange: ( row: RepeaterRowModel ) => void
	): WPElement
	{
		const updateValue = ( id: string, value: RepeaterFieldValue ): void => {
			onChange( {
				...row,
				values: { ...row.values, [ id ]: value },
			} );
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__repeater-row-fields' },
			...fields.map( ( field ) => {
				const value = row.values[ field.id ];
				const isWide = this.fieldService.isWide( field.type );

				return this.createElement(
					'div',
					{
						key: field.id,
						className: isWide
							? 'ds-custom-blocks-kit-edit-modal__repeater-row-field ds-custom-blocks-kit-edit-modal__repeater-row-field--wide'
							: 'ds-custom-blocks-kit-edit-modal__repeater-row-field',
					},
					this.renderRowField( field, value, ( updated ) => updateValue( field.id, updated ) )
				);
			} )
		);
	}

	private collapsedRowLabel( fields: RepeaterFieldModel[], row: RepeaterRowModel ): string
	{
		const field = fields.find( ( candidate ) => this.fieldService.isTextType( candidate.type ) );
		const value = field ? row.values[ field.id ] : null;

		if ( typeof value !== 'string' ) {
			return '';
		}

		return value
			.replace( /<[^>]*>/g, ' ' )
			.replace( /&nbsp;|&#160;/gi, ' ' )
			.replace( /\s+/g, ' ' )
			.trim();
	}

	private renderRowField(
		field: RepeaterFieldModel,
		value: RepeaterFieldValue,
		onChange: ( value: RepeaterFieldValue ) => void
	): WPElement
	{
		if ( field.type === 'repeater' ) {
			const fields = field.fields ?? [];
			const rows = Array.isArray( value ) ? value : [];

			return this.rowController.render<RepeaterRowModel>( {
				title: field.name,
				itemLabel: 'Row',
				addLabel: 'Add row',
				emptyMessage: 'No rows added yet.',
				items: rows,
				createItem: () => this.formService.createRepeaterRow( fields ),
				getCollapsedLabel: ( row ) => this.collapsedRowLabel( fields, row ),
				onChange,
				renderFields: fields.length
					? ( row, updateRow ) => this.renderRowFields( fields, row, updateRow )
					: undefined,
			} );
		}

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
				onChange: ( updated: MediaItemModel | null ) => onChange( updated ),
			} );
		}

		return this.fieldController.render( {
			type: field.type,
			label: field.name,
			value: typeof value === 'string' ? value : '',
			onChange: ( updated: string ) => onChange( updated ),
		} );
	}

	private objectReferenceValue( value: RepeaterFieldValue ): ObjectReferenceModel | null
	{
		if ( value === null || typeof value !== 'object' || Array.isArray( value ) ) {
			return null;
		}

		const candidate = value as Partial<ObjectReferenceModel>;
		const id = Number( candidate.id );

		if ( id < 1 || ( candidate.type !== 'post' && candidate.type !== 'taxonomy' ) ) {
			return null;
		}

		return { id, type: candidate.type };
	}

	private mediaValue( value: RepeaterFieldValue ): MediaItemModel | null
	{
		if ( value === null || typeof value !== 'object' || Array.isArray( value ) ) {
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
