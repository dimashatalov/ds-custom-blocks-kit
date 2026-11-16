import { editorWp, type WPElement } from '../models/editor-wp-model';
import type { TemplateImageModel } from '../models/page-block-form-model';
import type { TemplateCategoryModel } from '../models/template-library-model';
import { FormFieldController } from './forms/form-field-controller';

interface TemplateSaveModalProps
{
	categories: TemplateCategoryModel[];
	initialImage: TemplateImageModel | null;
	onSave: (
		name: string,
		slug: string,
		categoryId: number,
		image: TemplateImageModel | null,
		includeContent: boolean
	) => Promise<void>;
	onUploadImage: ( file: File ) => Promise<TemplateImageModel>;
	onCreateCategory: ( name: string ) => Promise<TemplateCategoryModel>;
	onRenameCategory: ( categoryId: number, name: string ) => Promise<TemplateCategoryModel>;
	onDeleteCategory: ( categoryId: number ) => Promise<void>;
	onClose: () => void;
}

export class TemplateSaveModalController
{
	private readonly fieldController = new FormFieldController();
	private readonly createElement = editorWp.element.createElement;

	render( props: TemplateSaveModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( {
		categories,
		initialImage,
		onSave,
		onUploadImage,
		onCreateCategory,
		onRenameCategory,
		onDeleteCategory,
		onClose,
	}: TemplateSaveModalProps ): WPElement => {
		const [ name, setName ] = editorWp.element.useState( '' );
		const [ slug, setSlug ] = editorWp.element.useState( '' );
		const [ slugEdited, setSlugEdited ] = editorWp.element.useState( false );
		const [ categoryId, setCategoryId ] = editorWp.element.useState( categories[ 0 ]?.id ?? 0 );
		const [ includeContent, setIncludeContent ] = editorWp.element.useState( true );
		const [ newCategoryName, setNewCategoryName ] = editorWp.element.useState( '' );
		const [ categoryNames, setCategoryNames ] = editorWp.element.useState<Record<number, string>>( {} );
		const [ busyAction, setBusyAction ] = editorWp.element.useState( '' );
		const [ message, setMessage ] = editorWp.element.useState( '' );
		const [ templateImage, setTemplateImage ] = editorWp.element.useState<TemplateImageModel | null>( initialImage );

		editorWp.element.useEffect( () => {
			if ( ! categories.some( ( category ) => category.id === categoryId ) ) {
				setCategoryId( categories[ 0 ]?.id ?? 0 );
			}

			setCategoryNames( ( previous ) => categories.reduce<Record<number, string>>( ( names, category ) => ( {
				...names,
				[ category.id ]: previous[ category.id ] ?? category.name,
			} ), {} ) );
		}, [ categories ] );

		const createCategory = async (): Promise<void> => {
			if ( ! newCategoryName.trim() ) {
				return;
			}

			setBusyAction( 'create-category' );
			setMessage( '' );

			try {
				const category = await onCreateCategory( newCategoryName.trim() );
				setCategoryId( category.id );
				setNewCategoryName( '' );
			} catch ( error ) {
				setMessage( this.errorMessage( error ) );
			} finally {
				setBusyAction( '' );
			}
		};

		const renameCategory = async ( category: TemplateCategoryModel ): Promise<void> => {
			const nextName = ( categoryNames[ category.id ] ?? '' ).trim();

			if ( ! nextName ) {
				return;
			}

			setBusyAction( `rename-${ category.id }` );
			setMessage( '' );

			try {
				await onRenameCategory( category.id, nextName );
			} catch ( error ) {
				setMessage( this.errorMessage( error ) );
			} finally {
				setBusyAction( '' );
			}
		};

		const deleteCategory = async ( category: TemplateCategoryModel ): Promise<void> => {
			if ( ! window.confirm( `Delete the “${ category.name }” category?` ) ) {
				return;
			}

			setBusyAction( `delete-${ category.id }` );
			setMessage( '' );

			try {
				await onDeleteCategory( category.id );
			} catch ( error ) {
				setMessage( this.errorMessage( error ) );
			} finally {
				setBusyAction( '' );
			}
		};

		const save = async (): Promise<void> => {
			if ( ! name.trim() || ! categoryId ) {
				return;
			}

			setBusyAction( 'save' );
			setMessage( '' );

			try {
				await onSave( name.trim(), slug.trim(), categoryId, templateImage, includeContent );
			} catch ( error ) {
				setMessage( this.errorMessage( error ) );
				setBusyAction( '' );
			}
		};

		const uploadImage = async ( event: Event ): Promise<void> => {
			const input = event.target as HTMLInputElement;
			const file = input.files?.[ 0 ];

			if ( ! file ) {
				return;
			}

			setBusyAction( 'upload-image' );
			setMessage( '' );

			try {
				setTemplateImage( await onUploadImage( file ) );
			} catch ( error ) {
				setMessage( this.errorMessage( error ) );
			} finally {
				input.value = '';
				setBusyAction( '' );
			}
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				title: 'Save as Template',
				className: 'ds-custom-blocks-kit-template-modal',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-template-modal__body' },
				this.fieldController.render( {
					type: 'text',
					label: 'Name',
					value: name,
					maxLength: 191,
					required: true,
					placeholder: 'Custom name',
					onChange: ( value ) => {
						setName( value );

						if ( ! slugEdited ) {
							setSlug( this.slugFromName( value ) );
						}
					},
				} ),
				this.fieldController.render( {
					type: 'text',
					label: 'Slug',
					value: slug,
					maxLength: 191,
					required: true,
					placeholder: 'custom-name',
					onChange: ( value ) => {
						setSlug( value );
						setSlugEdited( true );
					},
				} ),
				this.createElement(
					'fieldset',
					{ className: 'ds-custom-blocks-kit-template-modal__content-choice' },
					this.createElement( 'legend', null, 'Template field values' ),
					this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-template-modal__content-choice-option' },
						this.createElement( 'input', {
							type: 'radio',
							name: 'ds-custom-blocks-kit-template-content',
							value: 'include',
							checked: includeContent,
							onChange: () => setIncludeContent( true ),
						} ),
						this.createElement( 'span', null, 'Include current content' )
					),
					this.createElement(
						'label',
						{ className: 'ds-custom-blocks-kit-template-modal__content-choice-option' },
						this.createElement( 'input', {
							type: 'radio',
							name: 'ds-custom-blocks-kit-template-content',
							value: 'empty',
							checked: ! includeContent,
							onChange: () => setIncludeContent( false ),
						} ),
						this.createElement( 'span', null, 'Save with empty fields' )
					)
				),
				this.createElement(
					'label',
					{ className: 'ds-custom-blocks-kit-edit-modal__field' },
					this.createElement( 'span', null, 'Category' ),
					this.createElement(
						'select',
						{
							value: categoryId,
							onChange: ( event: Event ) => setCategoryId( Number( ( event.target as HTMLSelectElement ).value ) ),
						},
						...categories.map( ( category ) => this.createElement(
							'option',
							{ key: category.id, value: category.id },
							category.name
						) )
					)
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-template-modal__image-field' },
					this.createElement( 'span', { className: 'ds-custom-blocks-kit-template-modal__image-label' }, 'Template image' ),
					templateImage && this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-modal__image-preview' },
						this.createElement( 'img', {
							src: templateImage.url,
							alt: templateImage.fileName,
						} ),
						this.createElement( 'span', null, templateImage.fileName )
					),
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-modal__image-actions' },
						this.createElement( 'input', {
							type: 'file',
							accept: 'image/jpeg,image/png,image/gif,image/webp',
							disabled: Boolean( busyAction ),
							'aria-label': 'Upload template image',
							onChange: uploadImage,
						} ),
						templateImage && this.createElement(
							'button',
							{
								type: 'button',
								className: 'ds-custom-blocks-kit-template-modal__delete',
								disabled: Boolean( busyAction ),
								onClick: () => setTemplateImage( null ),
							},
							'Remove image'
						)
					),
					this.createElement(
						'small',
						{ className: 'ds-custom-blocks-kit-template-modal__image-note' },
						busyAction === 'upload-image'
							? 'Uploading image…'
							: 'Stored in uploads. It will not appear in the Media Library.'
					)
				),
				this.createElement(
					'section',
					{ className: 'ds-custom-blocks-kit-template-modal__categories' },
					this.createElement( 'h3', null, 'Manage categories' ),
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-modal__category-create' },
						this.fieldController.render( {
							type: 'text',
							label: 'New category',
							value: newCategoryName,
							onChange: setNewCategoryName,
						} ),
						this.createElement(
							'button',
							{
								type: 'button',
								className: 'button button-secondary',
								disabled: Boolean( busyAction ) || ! newCategoryName.trim(),
								'aria-busy': busyAction === 'create-category',
								onClick: createCategory,
							},
							busyAction === 'create-category' ? 'Creating…' : 'Create category'
						)
					),
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-modal__category-list' },
						...categories.map( ( category ) => this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-template-modal__category-row', key: category.id },
							this.createElement( 'input', {
								type: 'text',
								value: categoryNames[ category.id ] ?? category.name,
								'aria-label': `Category name: ${ category.name }`,
								onChange: ( event: Event ) => setCategoryNames( ( previous ) => ( {
									...previous,
									[ category.id ]: ( event.target as HTMLInputElement ).value,
								} ) ),
							} ),
							this.createElement(
								'button',
								{
									type: 'button',
									className: 'button button-secondary',
									disabled: Boolean( busyAction ),
									'aria-busy': busyAction === `rename-${ category.id }`,
									onClick: () => renameCategory( category ),
								},
								busyAction === `rename-${ category.id }` ? 'Renaming…' : 'Rename'
							),
							this.createElement(
								'button',
								{
									type: 'button',
									className: 'ds-custom-blocks-kit-template-modal__delete',
									disabled: Boolean( busyAction ),
									'aria-busy': busyAction === `delete-${ category.id }`,
									onClick: () => deleteCategory( category ),
								},
								busyAction === `delete-${ category.id }` ? 'Deleting…' : 'Delete'
							)
						) )
					)
				),
				message && this.createElement(
					'p',
					{ className: 'ds-custom-blocks-kit-template-modal__message', role: 'alert' },
					message
				),
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-template-modal__footer' },
					this.createElement(
						'button',
						{ type: 'button', className: 'button button-secondary', disabled: Boolean( busyAction ), onClick: onClose },
						'Cancel'
					),
					this.createElement(
						'button',
						{
							type: 'button',
							className: 'button button-primary',
							disabled: Boolean( busyAction ) || ! name.trim() || ! slug.trim() || ! categoryId,
							'aria-busy': busyAction === 'save',
							onClick: save,
						},
						busyAction === 'save' ? 'Saving…' : 'Save as Template'
					)
				)
			)
		);
	};

	private errorMessage( error: unknown ): string
	{
		return error instanceof Error ? error.message : 'The request could not be completed.';
	}

	private slugFromName( value: string ): string
	{
		return value.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' ) || 'template';
	}
}
