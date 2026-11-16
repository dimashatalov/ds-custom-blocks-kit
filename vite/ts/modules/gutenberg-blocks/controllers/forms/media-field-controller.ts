import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { MediaFieldModel } from '../../models/forms/form-field-model';

interface SelectedMedia
{
	id: number;
	url: string;
	title?: string;
	filename?: string;
}

export class MediaFieldController
{
	private readonly createElement = editorWp.element.createElement;

	render( { type, label, value, onChange }: MediaFieldModel ): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__upload' },
			this.createElement( 'h3', null, label ),
			value
				? type === 'image'
					? this.createElement( 'img', {
						className: 'ds-custom-blocks-kit-edit-modal__image-preview',
						src: value.url,
						alt: value.title,
					} )
					: this.createElement( 'p', null, value.title || value.url )
				: this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-edit-modal__empty' },
					`No ${ type } selected.`
				),
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__upload-actions' },
				this.createElement( editorWp.blockEditor.MediaUpload, {
					allowedTypes: type === 'image' ? [ 'image' ] : undefined,
					value: value?.id,
					onSelect: ( media: SelectedMedia ) => onChange( {
						id: media.id,
						url: media.url,
						title: media.title || media.filename || '',
					} ),
					render: ( { open }: { open: () => void } ) => this.createElement(
						'button',
						{ type: 'button', className: 'button button-secondary', onClick: open },
						value ? `Replace ${ type }` : `Choose ${ type }`
					),
				} ),
				value && this.createElement(
					'button',
					{ type: 'button', className: 'button button-link-delete', onClick: () => onChange( null ) },
					'Remove'
				)
			)
		);
	}
}
