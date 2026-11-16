type WPElement = unknown;

declare const wp: {
	blocks: {
		registerBlockType: ( name: string, settings: {
			title: string;
			description: string;
			category: string;
			icon: string;
			supports: {
				inserter: true;
				html: false;
			};
			edit: () => WPElement;
			save: () => null;
		} ) => void;
	};
	blockEditor: {
		useBlockProps: ( props: Record<string, unknown> ) => Record<string, unknown>;
	};
	element: {
		createElement: (
			type: unknown,
			props: Record<string, unknown> | null,
			...children: unknown[]
		) => WPElement;
	};
};

export class PageContentForTemplateBlockController
{
	private readonly createElement = wp.element.createElement;

	public register(): void
	{
		wp.blocks.registerBlockType( 'ds-custom-blocks-kit/page-content-for-template', {
			title: 'Page Content For Template',
			description: 'A placeholder for page content in a page template.',
			category: 'ds-page-blocks',
			icon: 'admin-page',
			supports: {
				inserter: true,
				html: false,
			},
			edit: () => this.renderPlaceholder(),
			save: () => null,
		} );
	}

	private renderPlaceholder(): WPElement
	{
		const blockProps = wp.blockEditor.useBlockProps( {
			className: 'ds-custom-blocks-kit-page-content-for-template',
		} );

		return this.createElement(
			'div',
			blockProps,
			this.createElement( 'strong', null, 'Page Content For Template' )
		);
	}
}
