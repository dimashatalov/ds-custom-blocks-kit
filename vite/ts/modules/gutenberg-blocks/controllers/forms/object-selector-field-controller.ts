import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { ObjectReferenceModel, ObjectSelectorItemModel } from '../../models/object-selector-model';
import { ObjectSelectorModalController } from '../object-selector-modal-controller';

interface ObjectSelectorFieldProps
{
	label: string;
	value: ObjectReferenceModel | null;
	onChange: ( value: ObjectReferenceModel | null ) => void;
}

export class ObjectSelectorFieldController
{
	private readonly modalController = new ObjectSelectorModalController();
	private readonly createElement = editorWp.element.createElement;

	render( props: ObjectSelectorFieldProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { label, value, onChange }: ObjectSelectorFieldProps ): WPElement => {
		const [ isOpen, setOpen ] = editorWp.element.useState( false );
		const [ selectedLabel, setSelectedLabel ] = editorWp.element.useState( this.fallbackLabel( value ) );

		editorWp.element.useEffect( () => {
			setSelectedLabel( this.fallbackLabel( value ) );
		}, [ value?.id, value?.type ] );

		const select = ( item: ObjectSelectorItemModel ): void => {
			onChange( { id: item.id, type: item.type } );
			setSelectedLabel( `${ item.label } (${ item.typeLabel })` );
			setOpen( false );
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__object-selector' },
			this.createElement( 'span', { className: 'ds-custom-blocks-kit-edit-modal__object-selector-label' }, label ),
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__object-selector-control' },
				this.createElement(
					'button',
					{ type: 'button', className: 'button button-secondary', onClick: () => setOpen( true ) },
					selectedLabel || 'Select object'
				),
				value && this.createElement(
					'button',
					{
						type: 'button',
						className: 'ds-custom-blocks-kit-edit-modal__repeater-delete',
						onClick: () => onChange( null ),
					},
					'Remove'
				)
			),
			isOpen && this.modalController.render( {
				selected: value,
				onSelect: select,
				onResolveSelected: ( item ) => {
					if ( item ) {
						setSelectedLabel( `${ item.label } (${ item.typeLabel })` );
					}
				},
				onClose: () => setOpen( false ),
			} )
		);
	};

	private fallbackLabel( value: ObjectReferenceModel | null ): string
	{
		return value ? `${ value.type === 'post' ? 'Post' : 'Taxonomy' } #${ value.id }` : '';
	}
}
