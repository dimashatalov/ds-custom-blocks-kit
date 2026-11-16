import { editorWp, type WPElement } from '../models/editor-wp-model';
import type { PageBlockTemplateModel } from '../models/page-block-form-model';

interface TemplateManagerModalProps
{
	templates: PageBlockTemplateModel[];
	onEdit: ( template: PageBlockTemplateModel ) => void;
	onDelete: ( template: PageBlockTemplateModel ) => Promise<void>;
	onClose: () => void;
}

export class TemplateManagerModalController
{
	private readonly createElement = editorWp.element.createElement;

	render( props: TemplateManagerModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { templates, onEdit, onDelete, onClose }: TemplateManagerModalProps ): WPElement => {
		const [ busyId, setBusyId ] = editorWp.element.useState<string | null>( null );
		const [ message, setMessage ] = editorWp.element.useState( '' );

		const deleteTemplate = async ( template: PageBlockTemplateModel ): Promise<void> => {
			if ( busyId || ! window.confirm( `Delete “${ template.label }” permanently?` ) ) {
				return;
			}

			setBusyId( template.id );
			setMessage( '' );

			try {
				await onDelete( template );
			} catch ( error ) {
				setMessage( error instanceof Error ? error.message : 'The template could not be deleted.' );
			} finally {
				setBusyId( null );
			}
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				title: 'Template Manager',
				className: 'ds-custom-blocks-kit-template-manager',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-template-manager__body' },
				this.createElement( 'p', null, 'Edit template details and fields, or delete templates you no longer need.' ),
				message && this.createElement( 'p', { className: 'ds-custom-blocks-kit-template-manager__message', role: 'alert' }, message ),
				templates.length === 0
					? this.createElement( 'p', { className: 'ds-custom-blocks-kit-edit-modal__empty' }, 'No templates found.' )
					: this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-manager__list' },
						...templates.map( ( template ) => this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-template-manager__row', key: template.id },
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-template-manager__details' },
								this.createElement( 'strong', null, template.label ),
								this.createElement( 'span', null, `${ template.categoryName } · ${ template.slug }` ),
								this.createElement(
									'span',
									{ className: template.status === 'active'
										? 'ds-custom-blocks-kit-template-manager__status'
										: 'ds-custom-blocks-kit-template-manager__status ds-custom-blocks-kit-template-manager__status--disabled' },
									template.status === 'active' ? 'Active' : 'Disabled'
								)
							),
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-template-manager__actions' },
								this.createElement(
									'button',
									{
										type: 'button',
										className: 'button button-secondary',
										disabled: busyId !== null,
										onClick: () => onEdit( template ),
									},
									'Edit'
								),
								this.createElement(
									'button',
									{
										type: 'button',
										className: 'button button-link-delete',
										disabled: busyId !== null,
										onClick: () => deleteTemplate( template ),
									},
									busyId === template.id ? 'Deleting…' : 'Delete'
								)
							)
						) )
					),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-template-manager__footer' },
					this.createElement( 'button', { type: 'button', className: 'button button-primary', onClick: onClose }, 'Close' )
				)
			)
		);
	};
}
