import { editorWp, templateConfig, type WPElement } from '../models/editor-wp-model';
import type {
	ObjectReferenceModel,
	ObjectSelectorFilterModel,
	ObjectSelectorItemModel,
} from '../models/object-selector-model';
import { ObjectSelectorApiService } from '../services/object-selector-api-service';

interface ObjectSelectorModalProps
{
	selected: ObjectReferenceModel | null;
	postType?: string;
	onSelect: ( item: ObjectSelectorItemModel ) => void;
	onResolveSelected: ( item: ObjectSelectorItemModel | null ) => void;
	onClose: () => void;
}

export class ObjectSelectorModalController
{
	private readonly api = new ObjectSelectorApiService();
	private readonly createElement = editorWp.element.createElement;

	render( props: ObjectSelectorModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( {
		selected,
		postType,
		onSelect,
		onResolveSelected,
		onClose,
	}: ObjectSelectorModalProps ): WPElement => {
		const [ search, setSearch ] = editorWp.element.useState( '' );
		const [ filter, setFilter ] = editorWp.element.useState( postType ? `post:${ postType }` : 'all' );
		const [ page, setPage ] = editorWp.element.useState( 1 );
		const [ items, setItems ] = editorWp.element.useState<ObjectSelectorItemModel[]>( [] );
		const [ postFilters, setPostFilters ] = editorWp.element.useState<ObjectSelectorFilterModel[]>( [] );
		const [ taxonomyFilters, setTaxonomyFilters ] = editorWp.element.useState<ObjectSelectorFilterModel[]>( [] );
		const [ hasMore, setHasMore ] = editorWp.element.useState( false );
		const [ isLoading, setLoading ] = editorWp.element.useState( false );
		const [ message, setMessage ] = editorWp.element.useState( '' );
		const [ activeLanguage, setActiveLanguage ] = editorWp.element.useState( templateConfig.activeLanguage );

		editorWp.element.useEffect( () => {
			let isActive = true;
			const timer = window.setTimeout( () => {

				setLoading( true );
				setMessage( '' );

				this.api.search( search, filter, page, selected )
					.then( ( response ) => {

						if ( ! isActive ) {
							return;
						}

						setItems( ( previous ) => page === 1 ? response.items : [ ...previous, ...response.items ] );
						setPostFilters( response.filters.posts );
						setTaxonomyFilters( response.filters.taxonomies );
						setHasMore( response.hasMore );
						setActiveLanguage( response.activeLanguage );
						onResolveSelected( response.selected );

					} )
					.catch( ( error ) => {

						if ( isActive ) {
							setMessage( error instanceof Error ? error.message : 'Objects could not be loaded.' );
						}

					} )
					.finally( () => {

						if ( isActive ) {
							setLoading( false );
						}

					} );

			}, 250 );

			return () => {

				isActive = false;
				window.clearTimeout( timer );

			};
		}, [ search, filter, page, selected?.id, selected?.type, postType ] );

		const updateSearch = ( value: string ): void => {
			setSearch( value );
			setPage( 1 );
		};

		const updateFilter = ( value: string ): void => {
			setFilter( value );
			setPage( 1 );
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				title: postType ? 'Select Reusable Page Block' : 'Select Post, Page or Taxonomy',
				className: 'ds-custom-blocks-kit-object-selector-modal',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-object-selector-modal__body' },
				this.createElement(
				'div',
				{
					className: postType
						? 'ds-custom-blocks-kit-object-selector-modal__filters ds-custom-blocks-kit-object-selector-modal__filters--single'
						: 'ds-custom-blocks-kit-object-selector-modal__filters',
				},
					this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-edit-modal__field' },
						this.createElement( 'span', null, 'Search' ),
						this.createElement( 'input', {
							type: 'search',
							value: search,
							placeholder: postType ? 'Search reusable page blocks' : 'Search titles and taxonomy terms',
							onChange: ( event: Event ) => updateSearch( ( event.target as HTMLInputElement ).value ),
						} )
					),
					! postType && this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-edit-modal__field' },
						this.createElement( 'span', null, 'Filter' ),
						this.createElement(
							'select',
							{
								value: filter,
								onChange: ( event: Event ) => updateFilter( ( event.target as HTMLSelectElement ).value ),
							},
							this.createElement( 'option', { value: 'all' }, 'All posts and taxonomies' ),
							this.createFilterGroup( 'Post types', postFilters ),
							this.createFilterGroup( 'Taxonomies', taxonomyFilters )
						)
					)
				),
				! postType && this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-object-selector-modal__language' },
					`Active language: ${ activeLanguage }`
				),
				message && this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-object-selector-modal__message', role: 'alert' },
					message
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-object-selector-modal__results' },
					...items.map( ( item ) => this.createElement(
						'button',
						{
							key: `${ item.type }:${ item.id }`,
							type: 'button',
							className: selected?.id === item.id && selected.type === item.type
								? 'ds-custom-blocks-kit-object-selector-modal__result ds-custom-blocks-kit-object-selector-modal__result--selected'
								: 'ds-custom-blocks-kit-object-selector-modal__result',
							onClick: () => onSelect( item ),
						},
						this.createElement( 'strong', null, item.label ),
						this.createElement( 'span', null, `${ item.typeLabel } · ${ item.subtype } · ID ${ item.id }` )
					) ),
					! isLoading && items.length === 0 && this.createElement(
						'p',
						{ className: 'ds-custom-blocks-kit-edit-modal__empty' },
						'No matching objects found.'
					)
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-object-selector-modal__footer' },
					isLoading && this.createElement( 'span', null, 'Loading…' ),
					hasMore && ! isLoading && this.createElement(
						'button',
						{ type: 'button', className: 'button button-secondary', onClick: () => setPage( page + 1 ) },
						'Load more'
					),
					this.createElement(
						'button',
						{ type: 'button', className: 'button button-primary', onClick: onClose },
						'Close'
					)
				)
			)
		);
	};

	private createFilterGroup( label: string, filters: ObjectSelectorFilterModel[] ): WPElement
	{
		return this.createElement(
			'optgroup',
			{ label },
			...filters.map( ( filter ) => this.createElement(
				'option',
				{ key: filter.value, value: filter.value },
				filter.label
			) )
		);
	}
}
