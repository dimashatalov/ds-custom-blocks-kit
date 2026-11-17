export type WPElement = unknown;

interface TinyMCEEditor
{
	on: ( events: string, callback: () => void ) => void;
	getContent: () => string;
	setContent: ( content: string ) => void;
}

export interface PageBlockTemplatesConfig
{
	ajaxUrl: string;
	nonce: string;
	canManageTemplates: boolean;
	activeLanguage: string;
	actions: {
		load: string;
		save: string;
		update: string;
		delete: string;
		createCategory: string;
		renameCategory: string;
		deleteCategory: string;
		searchObjects: string;
		resolveObject: string;
		uploadTemplateImage: string;
	};
}

interface WPGlobal
{
	serverSideRender: unknown;
	editor: {
		initialize: ( id: string, settings: {
			tinymce: {
				height: number;
				toolbar1: string;
				toolbar2: string;
				block_formats: string;
				setup: ( editor: TinyMCEEditor ) => void;
			};
			quicktags: {
				buttons: string;
			};
			mediaButtons: boolean;
		} ) => void;
		remove: ( id: string ) => void;
	};
	blockEditor: {
		MediaUpload: unknown;
		BlockControls: unknown;
		useBlockProps: ( props: Record<string, unknown> ) => Record<string, unknown>;
	};
	components: {
		Modal: unknown;
		ToolbarButton: unknown;
		ToolbarGroup: unknown;
	};
	element: {
		createElement: (
			type: unknown,
			props: Record<string, unknown> | null,
			...children: unknown[]
		) => WPElement;
		useState: <T>(
			initialState: T
		) => [ T, ( state: T | ( ( previous: T ) => T ) ) => void ];
		useEffect: ( effect: () => void | ( () => void ), dependencies: unknown[] ) => void;
		useLayoutEffect: ( effect: () => void | ( () => void ), dependencies: unknown[] ) => void;
		useRef: <T>( value: T ) => { current: T };
	};
}

export const editorWp = ( window as unknown as { wp: WPGlobal } ).wp;
export function getTinyMCEEditor( id: string ): TinyMCEEditor | null
{
	const tinymce = ( window as unknown as {
		tinymce?: {
			get: ( editorId: string ) => TinyMCEEditor | null;
		};
	} ).tinymce;

	return tinymce?.get( id ) ?? null;
}
export const templateConfig = ( window as unknown as {
	pageBlockTemplatesConfig: PageBlockTemplatesConfig;
} ).pageBlockTemplatesConfig;
