import { GutenbergBlocksService } from '../services/gutenberg-blocks-service';
import { TemplateLibraryService } from '../services/template-library-service';
import type { PageBlockEditProps } from '../models/page-block-model';
import { PageBlockEditModalController } from './page-block-edit-modal-controller';
import { PageContentForTemplateBlockController } from './page-content-for-template-block-controller';
import { ReusablePageBlockController } from './reusable-page-block-controller';

type WPElement = unknown;

declare const wp: {
	blocks: {
		registerBlockType: ( name: string, settings: {
			title: string;
			description: string;
			category: string;
			icon: WPElement;
			attributes: {
				blockId: { type: 'string' };
				templateId: { type: 'string'; default: 'default' };
				templateSlug: { type: 'string'; default: 'default' };
				templateName: { type: 'string' };
				payload: { type: 'object' };
				align: { type: 'string'; default: 'full' };
			};
			edit: ( props: PageBlockEditProps ) => WPElement;
			save: () => null;
		} ) => void;
	};
	blockEditor: {
		BlockControls: unknown;
		useBlockProps: ( props: Record<string, unknown> ) => Record<string, unknown>;
	};
	components: {
		ToolbarButton: unknown;
		ToolbarGroup: unknown;
	};
	element: {
		createElement: (
			type: unknown,
			props: Record<string, unknown> | null,
			...children: unknown[]
		) => WPElement;
		useEffect: ( effect: () => void, dependencies: unknown[] ) => void;
		useState: <T>( initialState: T ) => [ T, ( state: T ) => void ];
	};
	serverSideRender: unknown;
};

export class GutenbergBlocksController
{
	private readonly service = new GutenbergBlocksService();
	private readonly editModalController = new PageBlockEditModalController();
	private readonly pageContentForTemplateBlockController = new PageContentForTemplateBlockController();
	private readonly reusablePageBlockController = new ReusablePageBlockController();
	private readonly templateLibraryService = new TemplateLibraryService();
	private readonly createElement = wp.element.createElement;

	register(): void
	{
		wp.blocks.registerBlockType( 'ds-custom-blocks-kit/page-block', {
			title: 'Page Block',
			description: 'A placeholder page block.',
			category: 'ds-page-blocks',
			icon: this.createIcon(),
			attributes: {
				blockId: { type: 'string' },
				templateId: { type: 'string', default: 'default' },
				templateSlug: { type: 'string', default: 'default' },
				templateName: { type: 'string' },
				payload: { type: 'object' },
				align: { type: 'string', default: 'full' },
			},
			edit: ( props ) => this.editPageBlock( props ),
			save: () => null,
		} );

		this.pageContentForTemplateBlockController.register();
		this.reusablePageBlockController.register();
	}

	private editPageBlock( { attributes, setAttributes }: PageBlockEditProps ): WPElement
	{
		const [ isPreview, setIsPreview ] = wp.element.useState( false );
		const [ isEditing, setIsEditing ] = wp.element.useState( false );
		const [ templateName, setTemplateName ] = wp.element.useState(
			attributes.templateName || this.fallbackTemplateName( attributes.templateSlug )
		);
		const templateId = attributes.templateId ?? 'default';
		const blockProps = wp.blockEditor.useBlockProps( {
			align: attributes.align,
			className: isPreview
				? 'ds-custom-blocks-kit-page-block-preview'
				: 'ds-custom-blocks-kit-page-block-editor-wrap',
		} );
		wp.element.useEffect( () => {
			setTemplateName( attributes.templateName || this.fallbackTemplateName( attributes.templateSlug ) );

			if ( attributes.templateName || templateId === 'default' || ! this.templateLibraryService.canManage ) {
				return;
			}

			this.templateLibraryService.load()
				.then( ( library ) => {
					const selected = library.templates.find( ( template ) => template.id === templateId )
						?? library.templates.find( ( template ) => template.slug === attributes.templateSlug );

					if ( selected ) {
						setTemplateName( selected.label );
					}
				} )
				.catch( () => undefined );
		}, [ templateId, attributes.templateName, attributes.templateSlug ] );

		wp.element.useEffect(
			() => {
				if ( ! attributes.blockId ) {
					setAttributes( { blockId: this.service.createBlockId() } );
				}
			},
			[ attributes.blockId, setAttributes ]
		);

		const toolbar = this.createToolbar( isPreview, setIsPreview, () => setIsEditing( true ) );
		const editModal = isEditing
			? this.editModalController.render( {
				attributes,
				onSave: ( changes ) => {
					setAttributes( changes );
					setIsEditing( false );
				},
				onClose: () => setIsEditing( false ),
			} )
			: null;

		if ( isPreview ) {
			return this.createElement(
			'div',
			blockProps,
				toolbar,
				this.createElement( wp.serverSideRender, {
					block: 'ds-custom-blocks-kit/page-block',
					attributes,
					httpMethod: 'POST',
				} ),
				editModal
			);
		}

		return this.createElement(
			'div',
			blockProps,
			this.createElement(
				'section',
				{ className: 'ds-custom-blocks-kit-page-block-editor' },
				toolbar,
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-page-block-editor__content' },
					this.createElement( 'span', { className: 'ds-custom-blocks-kit-page-block-editor__eyebrow' }, 'Page block' ),
					this.createElement( 'div', { className: 'ds-custom-blocks-kit-page-block-editor__title' }, templateName ),
					this.createElement(
						'p',
						{ className: 'ds-custom-blocks-kit-page-block-editor__description' },
						'Edit this page block to select block you want or create new one'
					)
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-page-block-editor__meta' },
					this.createElement( 'span', { className: 'ds-custom-blocks-kit-page-block-editor__meta-label' }, 'Block ID' ),
					this.createElement(
						'code',
						{ className: 'ds-custom-blocks-kit-page-block-editor__id' },
						attributes.blockId ?? 'Generating UUID…'
					)
				)
			),
			editModal
		);
	}

	private fallbackTemplateName( slug?: string ): string
	{
		if ( ! slug || slug === 'default' ) {
			return 'Default';
		}

		return slug
			.split( /[-_]+/ )
			.filter( Boolean )
			.map( ( word ) => word.charAt( 0 ).toUpperCase() + word.slice( 1 ) )
			.join( ' ' );
	}

	private createToolbar(
		isPreview: boolean,
		setIsPreview: ( state: boolean ) => void,
		onEdit: () => void
	): WPElement
	{
		return this.createElement(
			wp.blockEditor.BlockControls,
			{ group: 'block' },
			this.createElement(
				wp.components.ToolbarGroup,
				null,
				this.createToolbarButton( 'edit', 'Edit', false, onEdit ),
				this.createToolbarButton( 'preview', 'Preview', isPreview, () => setIsPreview( ! isPreview ) )
			)
		);
	}

	private createToolbarButton(
		icon: 'edit' | 'preview',
		label: string,
		isActive: boolean,
		onClick: () => void
	): WPElement
	{
		return this.createElement(
			wp.components.ToolbarButton,
			{
				icon: this.createActionIcon( icon, isActive ),
				label,
				isActive,
				onClick,
			},
		);
	}

	private createActionIcon( name: 'edit' | 'preview', isActive: boolean ): WPElement
	{
		const paths = {
			edit: 'M3 17.25V21h3.75L17.8 9.95l-3.75-3.75L3 17.25zM20.7 7.05a1 1 0 0 0 0-1.4l-2.35-2.35a1 1 0 0 0-1.4 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
			preview: 'M12 5c-5 0-9.27 3.11-11 7 1.73 3.89 6 7 11 7s9.27-3.11 11-7c-1.73-3.89-6-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
		};

		return this.createElement(
			'svg',
			{
				viewBox: '0 0 24 24',
				width: 20,
				height: 20,
				'aria-hidden': true,
			},
			this.createElement( 'path', {
				d: paths[ name ],
				fill: name === 'preview' && isActive ? '#39FF14' : 'currentColor',
			} )
		);
	}

	private createIcon(): WPElement
	{
		return this.createElement(
			'svg',
			{
				viewBox: '0 0 24 24',
				'aria-hidden': true,
			},
			this.createElement( 'rect', { x: 3, y: 3, width: 18, height: 18, rx: 2, fill: '#39FF14' } ),
			this.createElement(
				'path',
				{
					d: 'M7 8h10M7 12h7M7 16h10',
					fill: 'none',
					stroke: '#15320F',
					strokeWidth: 1.8,
					strokeLinecap: 'round',
				}
			)
		);
	}
}
