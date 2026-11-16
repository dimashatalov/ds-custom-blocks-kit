import { ObjectSelectorModalController } from './object-selector-modal-controller';
import { editorWp, type WPElement } from '../models/editor-wp-model';
import type { ReusablePageBlockEditProps } from '../models/reusable-page-block-model';
import type { ObjectSelectorItemModel } from '../models/object-selector-model';

const REUSABLE_POST_TYPE = 'ds_cbk_reusable';

declare const wp: {
	blocks: {
		registerBlockType: ( name: string, settings: {
			title: string;
			description: string;
			category: string;
			icon: string;
			attributes: {
				postId: { type: 'number' };
				postType: { type: 'string' };
				postTitle: { type: 'string' };
			};
			edit: ( props: ReusablePageBlockEditProps ) => WPElement;
			save: () => null;
		} ) => void;
	};
};

export class ReusablePageBlockController
{
	private readonly selectorController = new ObjectSelectorModalController();
	private readonly createElement = editorWp.element.createElement;

	register(): void
	{
		wp.blocks.registerBlockType( 'ds-custom-blocks-kit/reusable-page-block', {
			title: 'Reusable Page Block',
			description: 'Insert content managed in one reusable page block.',
			category: 'ds-page-blocks',
			icon: 'screenoptions',
			attributes: {
				postId: { type: 'number' },
				postType: { type: 'string' },
				postTitle: { type: 'string' },
			},
			edit: ( props ) => this.editBlock( props ),
			save: () => null,
		} );
	}

	private editBlock( { attributes, setAttributes }: ReusablePageBlockEditProps ): WPElement
	{
		const [ isSelecting, setSelecting ] = editorWp.element.useState( false );
		const [ isPreview, setPreview ] = editorWp.element.useState( false );
		const blockProps = editorWp.blockEditor.useBlockProps( {
			className: isPreview
				? 'ds-custom-blocks-kit-page-block-preview'
				: 'ds-custom-blocks-kit-reusable-page-block-editor',
		} );
		const toolbar = this.createToolbar( isPreview, setPreview, () => setSelecting( true ) );
		const modal = isSelecting
			? this.selectorController.render( {
				selected: attributes.postId ? { id: attributes.postId, type: 'post' } : null,
				postType: REUSABLE_POST_TYPE,
				onSelect: ( item ) => this.selectBlock( item, setAttributes, () => setSelecting( false ) ),
				onResolveSelected: ( item ) => {
					if ( item?.subtype === REUSABLE_POST_TYPE && item.label !== attributes.postTitle ) {
						setAttributes( { postTitle: item.label, postType: REUSABLE_POST_TYPE } );
					}
				},
				onClose: () => setSelecting( false ),
			} )
			: null;

		if ( isPreview ) {
			return this.createElement(
				'div',
				blockProps,
				toolbar,
				this.createElement( editorWp.serverSideRender, {
					block: 'ds-custom-blocks-kit/reusable-page-block',
					attributes,
					httpMethod: 'POST',
				} ),
				modal
			);
		}

		return this.createElement(
			'div',
			blockProps,
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-reusable-page-block-editor__content' },
				this.createElement( 'span', { className: 'ds-custom-blocks-kit-reusable-page-block-editor__eyebrow' }, 'Reusable page block' ),
				this.createElement(
					'strong',
					{ className: 'ds-custom-blocks-kit-reusable-page-block-editor__title' },
					attributes.postId
						? attributes.postTitle || 'Untitled reusable content'
						: 'Choose a reusable page block'
				),
				this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-reusable-page-block-editor__description' },
					attributes.postId ? 'Its content is managed in one place.' : 'Select a reusable page block to insert its shared content.'
				),
				this.createElement(
					'button',
					{
						type: 'button',
						className: 'button button-secondary',
						onClick: () => setSelecting( true ),
					},
					attributes.postId ? 'Change reusable block' : 'Select reusable block'
				)
			),
			toolbar,
			modal
		);
	}

	private createToolbar(
		isPreview: boolean,
		setPreview: ( state: boolean ) => void,
		onSelect: () => void
	): WPElement
	{
		return this.createElement(
			editorWp.blockEditor.BlockControls,
			{ group: 'block' },
			this.createElement(
				editorWp.components.ToolbarGroup,
				null,
				this.createElement( editorWp.components.ToolbarButton, {
					icon: 'edit',
					label: 'Select reusable page block',
					onClick: onSelect,
				} ),
				this.createElement( editorWp.components.ToolbarButton, {
					icon: this.createPreviewIcon( isPreview ),
					label: 'Preview reusable page block',
					isActive: isPreview,
					onClick: () => setPreview( ! isPreview ),
				} )
			)
		);
	}

	private createPreviewIcon( isActive: boolean ): WPElement
	{
		return this.createElement(
			'svg',
			{
				viewBox: '0 0 24 24',
				width: 20,
				height: 20,
				'aria-hidden': true,
			},
			this.createElement( 'path', {
				d: 'M12 5c-5 0-9.27 3.11-11 7 1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
				fill: isActive ? '#39FF14' : 'currentColor',
			} )
		);
	}

	private selectBlock(
		item: ObjectSelectorItemModel,
		setAttributes: ReusablePageBlockEditProps['setAttributes'],
		close: () => void
	): void
	{
		if ( item.type !== 'post' || item.subtype !== REUSABLE_POST_TYPE ) {
			return;
		}

		setAttributes( {
			postId: item.id,
			postType: item.subtype,
			postTitle: item.label,
		} );
		close();
	}
}
