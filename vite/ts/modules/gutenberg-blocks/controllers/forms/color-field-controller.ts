import { editorWp, type WPElement } from '../../models/editor-wp-model';
import type { ColorFieldModel } from '../../models/forms/color-field-model';
import { ColorFieldService } from '../../services/color-field-service';

export class ColorFieldController
{
	private readonly service = new ColorFieldService();
	private readonly createElement = editorWp.element.createElement;

	render( props: ColorFieldModel ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { label, value, onChange }: ColorFieldModel ): WPElement => {
		const [ draft, setDraft ] = editorWp.element.useState( value );

		editorWp.element.useEffect( () => setDraft( value ), [ value ] );

		const updateHex = ( input: string ): void => {
			setDraft( input );

			if ( input.trim() === '' ) {
				onChange( '' );
				return;
			}

			if ( /^#?[0-9a-f]{6}$/i.test( input.trim() ) ) {
				const normalized = this.service.normalizeHex( input );

				if ( normalized ) {
					onChange( normalized );
				}
			}
		};

		const commitHex = (): void => {
			if ( draft.trim() === '' ) {
				setDraft( '' );
				onChange( '' );
				return;
			}

			const normalized = this.service.normalizeHex( draft );

			if ( normalized ) {
				onChange( normalized );
				setDraft( normalized );
			} else {
				setDraft( value );
			}
		};

		return this.createElement(
			'div',
			{ className: 'ds-custom-blocks-kit-edit-modal__color-field' },
			this.createElement( 'span', { className: 'ds-custom-blocks-kit-edit-modal__color-label' }, label ),
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__color-controls' },
				this.createElement(
					'div',
					{
						className: value
							? 'ds-custom-blocks-kit-edit-modal__color-swatch'
							: 'ds-custom-blocks-kit-edit-modal__color-swatch ds-custom-blocks-kit-edit-modal__color-swatch--empty',
						style: value ? { backgroundColor: value } : undefined,
					},
					this.createElement( 'input', {
						type: 'color',
						className: 'ds-custom-blocks-kit-edit-modal__color-picker',
						value: value || '#ffffff',
						'aria-label': `${ label } picker`,
						onChange: ( event: Event ) => {
							const color = ( event.target as HTMLInputElement ).value;
							setDraft( color );
							onChange( color );
						},
					} )
				),
				this.createElement( 'input', {
					type: 'text',
					className: 'ds-custom-blocks-kit-edit-modal__color-hex',
					value: draft,
					maxLength: 7,
					spellCheck: false,
					'aria-label': `${ label } hex value`,
					onChange: ( event: Event ) => updateHex( ( event.target as HTMLInputElement ).value ),
					onBlur: commitHex,
					onKeyDown: ( event: KeyboardEvent ) => {
						if ( event.key === 'Enter' ) {
							event.preventDefault();
							commitHex();
						}
					},
				} ),
				this.createElement(
					'button',
					{
						type: 'button',
						className: 'ds-custom-blocks-kit-edit-modal__color-clear',
						'aria-label': `Clear ${ label.toLowerCase() }`,
						disabled: ! value && ! draft,
						onClick: () => {
							setDraft( '' );
							onChange( '' );
						},
					},
					this.createElement( 'span', { 'aria-hidden': true }, '×' )
				)
			)
		);
	};
}
