import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { DropPosition, RepeaterControllerProps, RepeaterItemModel } from '../../models/repeater-model';
import { RepeaterService } from '../../services/repeater-service';

export class RepeaterController
{
	private readonly service = new RepeaterService();
	private readonly createElement = editorWp.element.createElement;

	render<T extends RepeaterItemModel>( props: RepeaterControllerProps<T> ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = <T extends RepeaterItemModel>( {
		title,
		itemLabel,
		addLabel,
		emptyMessage,
		items,
		createItem,
		getCollapsedLabel,
		onChange,
		renderFields,
		reorderable = true,
	}: RepeaterControllerProps<T> ): WPElement => {
		const [ draggedId, setDraggedId ] = editorWp.element.useState<string | null>( null );
		const [ dropTarget, setDropTarget ] = editorWp.element.useState<string | null>( null );
		const [ collapsedIds, setCollapsedIds ] = editorWp.element.useState<string[]>( [] );
		const draggedIdRef = editorWp.element.useRef<string | null>( null );

		const clearDrag = (): void => {
			draggedIdRef.current = null;
			setDraggedId( null );
			setDropTarget( null );
		};

		const getDropPosition = ( event: DragEvent ): DropPosition => {
			const bounds = ( event.currentTarget as HTMLElement ).getBoundingClientRect();
			return event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after';
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__repeater' },
			this.createElement( 'h3', { className: 'ds-custom-blocks-kit-edit-modal__repeater-heading' }, title ),
			items.length === 0
				? this.createElement( 'p', { className: 'ds-custom-blocks-kit-edit-modal__empty' }, emptyMessage )
			: items.map( ( item, index ) => {
					const isCollapsed = collapsedIds.includes( item.id );
					const collapsedLabel = getCollapsedLabel?.( item, index ).trim() || `${ itemLabel } ${ index + 1 }`;
					const dropBefore = dropTarget === `${ item.id }:before`;
					const dropAfter = dropTarget === `${ item.id }:after`;
					const className = [
						'ds-custom-blocks-kit-edit-modal__repeater-item',
						! renderFields && 'ds-custom-blocks-kit-edit-modal__repeater-item--compact',
						isCollapsed && 'ds-custom-blocks-kit-edit-modal__repeater-item--collapsed',
						draggedId === item.id && 'ds-custom-blocks-kit-edit-modal__repeater-item--dragging',
						dropBefore && 'ds-custom-blocks-kit-edit-modal__repeater-item--drop-before',
						dropAfter && 'ds-custom-blocks-kit-edit-modal__repeater-item--drop-after',
					].filter( Boolean ).join( ' ' );

					return this.createElement(
						'div',
						{
							key: item.id,
							className,
							onDragOver: ( event: DragEvent ) => {
								if ( ! reorderable || ! draggedIdRef.current || draggedIdRef.current === item.id ) {
									return;
								}

								event.preventDefault();
								event.stopPropagation();
								if ( event.dataTransfer ) {
									event.dataTransfer.dropEffect = 'move';
								}
								setDropTarget( `${ item.id }:${ getDropPosition( event ) }` );
							},
							onDrop: ( event: DragEvent ) => {
								event.preventDefault();
								event.stopPropagation();

								if ( reorderable && draggedIdRef.current ) {
									onChange( this.service.moveTo(
										items,
										draggedIdRef.current,
										item.id,
										getDropPosition( event )
									) );
								}

								clearDrag();
							},
						},
						this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__repeater-item-header' },
							this.createElement(
								'button',
								{
									type: 'button',
									className: 'ds-custom-blocks-kit-edit-modal__repeater-toggle',
									'aria-expanded': ! isCollapsed,
									'aria-controls': `ds-custom-blocks-kit-repeater-content-${ item.id }`,
									'aria-label': `${ isCollapsed ? 'Expand' : 'Collapse' } ${ itemLabel.toLowerCase() } ${ index + 1 }`,
									title: `${ isCollapsed ? 'Expand' : 'Collapse' } ${ itemLabel.toLowerCase() } ${ index + 1 }`,
									onClick: () => setCollapsedIds(
										isCollapsed
											? collapsedIds.filter( ( id ) => id !== item.id )
											: [ ...collapsedIds, item.id ]
									),
								},
								this.createElement(
									'span',
									{ className: 'ds-custom-blocks-kit-edit-modal__repeater-order' },
									index + 1
								),
								isCollapsed && this.createElement(
									'span',
									{ className: 'ds-custom-blocks-kit-edit-modal__repeater-collapsed-title' },
									collapsedLabel
								),
								this.createElement(
									'span',
									{ className: 'ds-custom-blocks-kit-edit-modal__repeater-toggle-icon', 'aria-hidden': true },
									isCollapsed ? '⌄' : '⌃'
								)
							),
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-edit-modal__repeater-actions' },
								reorderable && this.createElement(
									'button',
									{
										type: 'button',
										className: 'ds-custom-blocks-kit-edit-modal__repeater-control ds-custom-blocks-kit-edit-modal__repeater-handle',
										title: `Drag ${ itemLabel.toLowerCase() } ${ index + 1 }`,
										'aria-label': `Drag ${ itemLabel.toLowerCase() } ${ index + 1 }`,
										draggable: true,
										onDragStart: ( event: DragEvent ) => {
											event.stopPropagation();
											if ( event.dataTransfer ) {
												event.dataTransfer.effectAllowed = 'move';
												event.dataTransfer.setData( 'text/plain', item.id );
											}
											draggedIdRef.current = item.id;
											setDraggedId( item.id );
										},
										onDragEnd: ( event: DragEvent ) => {
											event.stopPropagation();
											clearDrag();
										},
									},
									'⋮⋮'
								),
								reorderable && this.createElement(
									'button',
									{
										type: 'button',
										className: 'ds-custom-blocks-kit-edit-modal__repeater-control',
										title: 'Move up',
										'aria-label': `Move ${ itemLabel.toLowerCase() } ${ index + 1 } up`,
										disabled: index === 0,
										onClick: () => onChange( this.service.moveBy( items, item.id, -1 ) ),
									},
									'↑'
								),
								reorderable && this.createElement(
									'button',
									{
										type: 'button',
										className: 'ds-custom-blocks-kit-edit-modal__repeater-control',
										title: 'Move down',
										'aria-label': `Move ${ itemLabel.toLowerCase() } ${ index + 1 } down`,
										disabled: index === items.length - 1,
										onClick: () => onChange( this.service.moveBy( items, item.id, 1 ) ),
									},
									'↓'
								),
								this.createElement(
									'button',
									{
										type: 'button',
										className: 'ds-custom-blocks-kit-edit-modal__repeater-delete',
										'aria-label': `Delete ${ itemLabel.toLowerCase() } ${ index + 1 }`,
										onClick: () => {

											setCollapsedIds( collapsedIds.filter( ( id ) => id !== item.id ) );
											onChange( this.service.remove( items, item.id ) );

										},
									},
									'Delete'
								)
							)
						),
						this.createElement(
							'div',
							{
								id: `ds-custom-blocks-kit-repeater-content-${ item.id }`,
								className: 'ds-custom-blocks-kit-edit-modal__repeater-item-content',
								hidden: isCollapsed,
							},
							renderFields
								? renderFields( item, ( updated ) => onChange( this.service.replace( items, updated ) ) )
								: null
						)
					);
				} ),
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__repeater-footer' },
				this.createElement(
					'button',
					{
						type: 'button',
						className: 'button button-secondary ds-custom-blocks-kit-edit-modal__repeater-add',
						onClick: () => {

							const newItem = createItem();

							setCollapsedIds( items.map( ( item ) => item.id ) );
							onChange( this.service.add( items, () => newItem ) );

						},
					},
					addLabel
				)
			)
		);
	};
}
