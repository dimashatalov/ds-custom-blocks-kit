import { editorWp, getTinyMCEEditor, type WPElement } from '../../models/editor-wp-model';
import type { VisualEditorModel } from '../../models/forms/visual-editor-model';

export class VisualEditorController
{
	private readonly createElement = editorWp.element.createElement;

	render( props: VisualEditorModel ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { label = 'Content', value, onChange }: VisualEditorModel ): WPElement => {
		const editorId = editorWp.element.useRef<string>( 'ds-cbk-editor-' + crypto.randomUUID() ).current;
		const textareaRef = editorWp.element.useRef<HTMLTextAreaElement | null>( null );
		const valueRef = editorWp.element.useRef( value );
		const lastEditorValueRef = editorWp.element.useRef( value );
		const onChangeRef = editorWp.element.useRef( onChange );

		valueRef.current = value;
		onChangeRef.current = onChange;

		editorWp.element.useLayoutEffect( () => {
			const textarea = textareaRef.current;

			if ( ! textarea ) {
				return;
			}

			textarea.value = valueRef.current;
			lastEditorValueRef.current = valueRef.current;

			editorWp.editor.initialize( editorId, {
				tinymce: {
					height: 260,
					toolbar1: 'formatselect,bold,italic,bullist,numlist,blockquote,alignleft,aligncenter,alignright,link,wp_more,spellchecker,fullscreen,wp_adv',
					toolbar2: 'strikethrough,hr,forecolor,pastetext,removeformat,charmap,outdent,indent,undo,redo,wp_help',
					block_formats: 'Paragraph=p;Heading 1=h1;Heading 2=h2;Heading 3=h3;Heading 4=h4;Heading 5=h5;Heading 6=h6;Preformatted=pre',
					setup: ( editor ) => {
						editor.on( 'init', () => {
							if ( editor.getContent() !== valueRef.current ) {
								editor.setContent( valueRef.current );
							}

							lastEditorValueRef.current = valueRef.current;
						} );

						editor.on( 'input change undo redo keyup blur', () => {
							const content = editor.getContent();

							if ( content === lastEditorValueRef.current ) {
								return;
							}

							lastEditorValueRef.current = content;
							onChangeRef.current( content );
						} );
					},
				},
				quicktags: {
					buttons: 'strong,em,link,ul,ol,li,code,close',
				},
				mediaButtons: false,
			} );

			return () => editorWp.editor.remove( editorId );
		}, [] );

		editorWp.element.useEffect( () => {
			const editor = getTinyMCEEditor( editorId );

			if ( editor && value !== lastEditorValueRef.current ) {
				editor.setContent( value );
				lastEditorValueRef.current = value;
			}
		}, [ value ] );

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__visual-editor' },
			this.createElement( 'textarea', {
				ref: textareaRef,
				id: editorId,
				className: 'wp-editor-area',
				rows: 12,
				'aria-label': label,
				onInput: ( event: Event ) => {
					const content = ( event.currentTarget as HTMLTextAreaElement ).value;

					lastEditorValueRef.current = content;
					onChangeRef.current( content );
				},
			} )
		);
	};
}
