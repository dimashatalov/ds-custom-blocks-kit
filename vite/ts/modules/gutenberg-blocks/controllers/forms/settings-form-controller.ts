import type { SettingsFormModel } from '../../models/forms/settings-form-model';
import type { FormControllerContext } from '../../models/page-block-form-model';
import { editorWp, type WPElement } from '../../models/editor-wp-model';

export class SettingsFormController
{
	private readonly createElement = editorWp.element.createElement;

	render( { value }: FormControllerContext<SettingsFormModel> ): WPElement
	{
		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__fields' },
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__field' },
				this.createElement( 'span', null, 'ID' ),
				this.createElement( 'code', { className: 'ds-custom-blocks-kit-edit-modal__id' }, value.blockId || 'Generating UUID…' )
			),
			this.createElement(
				'button',
				{ type: 'button', className: 'button button-secondary' },
				'Make it global'
			)
		);
	}
}
