import { ContentFormController } from './forms/content-form-controller';
import { ButtonsFormController } from './forms/buttons-form-controller';
import { CustomisationsFormController } from './forms/customisations-form-controller';
import { CustomFieldsFormController } from './forms/custom-fields-form-controller';
import { MediaFormController } from './forms/media-form-controller';
import { RepeatersFormController } from './forms/repeaters-form-controller';
import { SettingsFormController } from './forms/settings-form-controller';
import { TemplateManagerModalController } from './template-manager-modal-controller';
import { TemplateSaveModalController } from './template-save-modal-controller';
import { editorWp, type WPElement } from '../models/editor-wp-model';
import type { PageBlockFormModel, PageBlockFormTabId, PageBlockTemplateModel, PageBlockTemplatePayloadModel } from '../models/page-block-form-model';
import type { PageBlockAttributes } from '../models/page-block-model';
import type { TemplateLibraryModel } from '../models/template-library-model';
import { PageBlockFormService } from '../services/page-block-form-service';
import { TemplateLibraryService } from '../services/template-library-service';

interface ModalProps
{
	attributes: PageBlockAttributes;
	onSave: ( changes: PageBlockAttributes ) => void;
	onClose: () => void;
}

interface PageBlockDraft
{
	form: PageBlockFormModel;
	templateId: string;
	templateSlug: string;
	sourcePayload: PageBlockTemplatePayloadModel;
	activeTab: PageBlockFormTabId;
}

interface TemplateEditDraft
{
	id: string;
	name: string;
	slug: string;
	categoryId: number;
	status: 'active' | 'disabled';
}

export class PageBlockEditModalController
{
	private readonly service = new PageBlockFormService();
	private readonly libraryService = new TemplateLibraryService();
	private readonly contentController = new ContentFormController();
	private readonly repeatersController = new RepeatersFormController();
	private readonly customFieldsController = new CustomFieldsFormController();
	private readonly buttonsController = new ButtonsFormController();
	private readonly mediaController = new MediaFormController();
	private readonly customisationsController = new CustomisationsFormController();
	private readonly settingsController = new SettingsFormController();
	private readonly templateManagerController = new TemplateManagerModalController();
	private readonly templateModalController = new TemplateSaveModalController();
	private readonly createElement = editorWp.element.createElement;

	render( props: ModalProps ): WPElement
	{
		return this.createElement( this.renderView, { ...props } );
	}

	private readonly renderView = ( { attributes, onSave, onClose }: ModalProps ): WPElement => {
		const blockId = attributes.blockId ?? '';
		const defaultTemplate = this.service.getDefaultTemplate();
		const savedPayload = this.service.isPayload( attributes.payload )
			? this.service.normalizePayload( attributes.payload )
			: null;
		const [ library, setLibrary ] = editorWp.element.useState<TemplateLibraryModel>( this.libraryService.getSnapshot() );
		const [ templateId, setTemplateId ] = editorWp.element.useState( attributes.templateId ?? 'default' );
		const [ templateSlug, setTemplateSlug ] = editorWp.element.useState( attributes.templateSlug ?? 'default' );
		const [ sourcePayload, setSourcePayload ] = editorWp.element.useState<PageBlockTemplatePayloadModel>( savedPayload ?? defaultTemplate.payload );
		const [ activeTab, setActiveTab ] = editorWp.element.useState<PageBlockFormTabId>(
			sourcePayload.definition.tabs.find( ( tab ) => tab.visible && tab.enabled )?.id ?? 'content'
		);
		const [ form, setForm ] = editorWp.element.useState<PageBlockFormModel>( savedPayload
			? this.service.createFormFromPayload( savedPayload, blockId )
			: this.service.createForm( blockId ) );
		const [ isTemplateModalOpen, setTemplateModalOpen ] = editorWp.element.useState( false );
		const [ isTemplateManagerOpen, setTemplateManagerOpen ] = editorWp.element.useState( false );
		const [ isTemplatePickerOpen, setTemplatePickerOpen ] = editorWp.element.useState( false );
		const [ templateSelectionMode, setTemplateSelectionMode ] = editorWp.element.useState<'list' | 'thumbs'>( 'list' );
		const [ editingTemplate, setEditingTemplate ] = editorWp.element.useState<TemplateEditDraft | null>( null );
		const [ pageBlockDraft, setPageBlockDraft ] = editorWp.element.useState<PageBlockDraft | null>( null );
		const [ isTemplateSaving, setTemplateSaving ] = editorWp.element.useState( false );
		const [ isTemplateImageUploading, setTemplateImageUploading ] = editorWp.element.useState( false );
		const [ isLibraryLoading, setLibraryLoading ] = editorWp.element.useState( this.libraryService.canManage );
		const [ libraryMessage, setLibraryMessage ] = editorWp.element.useState( '' );
		const templates = [ defaultTemplate, ...library.templates.filter( ( item ) => item.status === 'active' ) ];
		const selectedTemplate = templates.find( ( item ) => item.id === templateId ) ?? null;
		const selectedTemplateLabel = selectedTemplate?.label ?? ( templateId === 'default'
			? defaultTemplate.label
			: templateSlug || templateId );
		const assignedTemplateIds = new Set<string>( [ defaultTemplate.id ] );
		const templateGroups = [
			{ name: 'Default', templates: [ defaultTemplate ] },
			...library.categories.map( ( category ) => {
				const categoryTemplates = templates.filter( ( item ) => item.id !== defaultTemplate.id && item.categoryId === category.id );

				categoryTemplates.forEach( ( item ) => assignedTemplateIds.add( item.id ) );

				return { name: category.name, templates: categoryTemplates };
			} ).filter( ( group ) => group.templates.length > 0 ),
		];
		const uncategorizedTemplates = templates.filter( ( item ) => ! assignedTemplateIds.has( item.id ) );

		if ( uncategorizedTemplates.length > 0 ) {
			templateGroups.push( { name: 'Other', templates: uncategorizedTemplates } );
		}

		const tabs = sourcePayload.definition.tabs.filter( ( tab ) => tab.visible );

		editorWp.element.useEffect( () => {
			if ( ! this.libraryService.canManage ) {
				return;
			}

			this.libraryService.load()
				.then( ( loaded ) => {
					setLibrary( loaded );

					const selected = templateId === 'default'
						? undefined
						: loaded.templates.find( ( item ) => item.id === templateId )
							?? loaded.templates.find( ( item ) => item.slug === templateSlug );

					if ( selected ) {
						const selectedPayload = this.service.normalizePayload( selected.payload );

						setTemplateId( selected.id );
						setTemplateSlug( selected.slug );

						if ( ! savedPayload ) {
							setSourcePayload( selectedPayload );
							setForm( this.service.createFormFromTemplate( selected, blockId ) );
							setActiveTab( selectedPayload.definition.tabs.find( ( tab ) => tab.visible && tab.enabled )?.id ?? 'content' );
						}
					}
				} )
				.catch( ( error ) => setLibraryMessage( this.errorMessage( error ) ) )
				.finally( () => setLibraryLoading( false ) );
		}, [] );

		const updateForm = <K extends PageBlockFormTabId>(
			tab: K,
			value: PageBlockFormModel[ K ]
		): void => {
			setForm( ( previous ) => ( { ...previous, [ tab ]: value } ) );
		};

		const selectTemplate = ( selected: PageBlockTemplateModel ): void => {
			const selectedPayload = this.service.normalizePayload( selected.payload );
			const firstTab = selectedPayload.definition.tabs.find( ( tab ) => tab.visible && tab.enabled );

			setTemplateId( selected.id );
			setTemplateSlug( selected.slug );
			setSourcePayload( selectedPayload );
			setForm( this.service.createFormFromTemplate( selected, blockId ) );
			setActiveTab( firstTab?.id ?? 'content' );
			setLibraryMessage( '' );
		};

		const beginTemplateEdit = ( selected: PageBlockTemplateModel ): void => {
			const selectedPayload = this.service.normalizePayload( selected.payload );

			setPageBlockDraft( { form, templateId, templateSlug, sourcePayload, activeTab } );
			setEditingTemplate( {
				id: selected.id,
				name: selected.label,
				slug: selected.slug,
				categoryId: selected.categoryId ?? library.categories[ 0 ]?.id ?? 0,
				status: selected.status,
			} );
			setTemplateId( selected.id );
			setTemplateSlug( selected.slug );
			setSourcePayload( selectedPayload );
			setForm( this.service.createFormFromTemplate( selected, blockId ) );
			setActiveTab( selectedPayload.definition.tabs.find( ( tab ) => tab.visible && tab.enabled )?.id ?? 'content' );
			setTemplateManagerOpen( false );
			setLibraryMessage( '' );
		};

		const restorePageBlockDraft = (): void => {
			if ( pageBlockDraft ) {
				setForm( pageBlockDraft.form );
				setTemplateId( pageBlockDraft.templateId );
				setTemplateSlug( pageBlockDraft.templateSlug );
				setSourcePayload( pageBlockDraft.sourcePayload );
				setActiveTab( pageBlockDraft.activeTab );
			}

			setEditingTemplate( null );
			setPageBlockDraft( null );
		};

		const cancelTemplateEdit = (): void => {
			restorePageBlockDraft();
			setTemplateManagerOpen( true );
		};

		const refreshLibrary = (): void => setLibrary( this.libraryService.getSnapshot() );

		const deleteManagedTemplate = async ( template: PageBlockTemplateModel ): Promise<void> => {
			await this.libraryService.deleteTemplate( template.id );
			refreshLibrary();
		};

		const saveManagedTemplate = async (): Promise<void> => {
			if ( ! editingTemplate || ! editingTemplate.name.trim() || ! editingTemplate.slug.trim() || ! editingTemplate.categoryId ) {
				return;
			}

			setTemplateSaving( true );
			setLibraryMessage( '' );

			try {
				const payload = this.service.createPayload(
					sourcePayload.definition.tabs,
					form,
					sourcePayload.templateImage ?? null
				);
				const saved = await this.libraryService.updateTemplate(
					editingTemplate.id,
					editingTemplate.name.trim(),
					editingTemplate.slug.trim(),
					editingTemplate.categoryId,
					editingTemplate.status,
					payload
				);

				refreshLibrary();
				restorePageBlockDraft();
				setTemplateManagerOpen( true );
				setLibraryMessage( `Template “${ saved.label }” updated.` );
			} catch ( error ) {
				setLibraryMessage( this.errorMessage( error ) );
			} finally {
				setTemplateSaving( false );
			}
		};

		const uploadManagedTemplateImage = async ( event: Event ): Promise<void> => {
			const input = event.target as HTMLInputElement;
			const file = input.files?.[ 0 ];

			if ( ! file ) {
				return;
			}

			setTemplateImageUploading( true );
			setLibraryMessage( '' );

			try {
				const image = await this.libraryService.uploadTemplateImage( file );
				setSourcePayload( ( previous ) => ( { ...previous, templateImage: image } ) );
			} catch ( error ) {
				setLibraryMessage( this.errorMessage( error ) );
			} finally {
				input.value = '';
				setTemplateImageUploading( false );
			}
		};

		const saveTemplate = async (
			name: string,
			slug: string,
			categoryId: number,
			image: PageBlockTemplateModel['payload']['templateImage'],
			includeContent: boolean
		): Promise<void> => {
			const templateForm = includeContent ? form : this.service.createEmptyForm( form );
			const payload = this.service.createPayload( sourcePayload.definition.tabs, templateForm, image ?? null );
			const saved = await this.libraryService.saveTemplate( name, slug, categoryId, payload );

			refreshLibrary();
			setTemplateId( saved.id );
			setTemplateSlug( saved.slug );
			setSourcePayload( this.service.normalizePayload( saved.payload ) );
			setTemplateModalOpen( false );
			setLibraryMessage( `Template “${ saved.label }” saved.` );
		};

		const savePageBlock = (): void => {
			onSave( {
				templateId,
				templateSlug,
				templateName: templateId === 'default'
					? defaultTemplate.label
					: library.templates.find( ( template ) => template.id === templateId )?.label ?? templateSlug,
				payload: this.service.createPayload( sourcePayload.definition.tabs, form, sourcePayload.templateImage ?? null ),
			} );
		};

		return this.createElement(
			editorWp.components.Modal,
			{
				contentLabel: editingTemplate ? `Edit template ${ editingTemplate.name }` : 'Edit Custom block',
				headerActions: this.createElement(
					'h2',
					{ className: 'ds-custom-blocks-kit-edit-modal__title' },
					editingTemplate ? 'Edit Page Block Template' : 'Edit Custom block'
				),
				className: 'ds-custom-blocks-kit-edit-modal',
				onRequestClose: onClose,
				shouldCloseOnClickOutside: false,
			},
			this.createElement(
				'div',
				{ className: 'ds-custom-blocks-kit-edit-modal__body' },
				this.createElement(
					'div',
					{ className: 'ds-custom-blocks-kit-edit-modal__template-pane' },
					editingTemplate
						? this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__template-edit-fields' },
							this.createElement(
								'label',
								{ className: 'ds-custom-blocks-kit-edit-modal__field' },
								this.createElement( 'span', null, 'Template name' ),
								this.createElement( 'input', {
									type: 'text',
									value: editingTemplate.name,
									required: true,
									maxLength: 191,
									onChange: ( event: Event ) => setEditingTemplate( ( previous ) => previous
										? { ...previous, name: ( event.target as HTMLInputElement ).value }
										: previous ),
								} )
							),
							this.createElement(
								'label',
								{ className: 'ds-custom-blocks-kit-edit-modal__field' },
								this.createElement( 'span', null, 'Slug' ),
								this.createElement( 'input', {
									type: 'text',
									value: editingTemplate.slug,
									required: true,
									maxLength: 191,
									onChange: ( event: Event ) => setEditingTemplate( ( previous ) => previous
										? { ...previous, slug: ( event.target as HTMLInputElement ).value }
										: previous ),
								} )
							),
							this.createElement(
								'label',
								{ className: 'ds-custom-blocks-kit-edit-modal__field' },
								this.createElement( 'span', null, 'Category' ),
								this.createElement(
									'select',
									{
										value: editingTemplate.categoryId,
										onChange: ( event: Event ) => setEditingTemplate( ( previous ) => previous
											? { ...previous, categoryId: Number( ( event.target as HTMLSelectElement ).value ) }
											: previous ),
									},
									...library.categories.map( ( category ) => this.createElement(
										'option',
										{ key: category.id, value: category.id },
										category.name
									) )
								)
							),
							this.createElement(
								'label',
								{ className: 'ds-custom-blocks-kit-edit-modal__field' },
								this.createElement( 'span', null, 'Status' ),
								this.createElement(
									'select',
									{
										value: editingTemplate.status,
										onChange: ( event: Event ) => setEditingTemplate( ( previous ) => previous
											? { ...previous, status: ( event.target as HTMLSelectElement ).value as TemplateEditDraft['status'] }
											: previous ),
									},
									this.createElement( 'option', { value: 'active' }, 'Active' ),
									this.createElement( 'option', { value: 'disabled' }, 'Disabled' )
								)
							)
						)
						: this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__template-selection' },
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-edit-modal__template-mode-toggle', role: 'group', 'aria-label': 'Template selection mode' },
								this.createElement(
									'button',
									{
										type: 'button',
										className: templateSelectionMode === 'list'
											? 'ds-custom-blocks-kit-edit-modal__template-mode-button ds-custom-blocks-kit-edit-modal__template-mode-button--active'
											: 'ds-custom-blocks-kit-edit-modal__template-mode-button',
										'aria-label': 'List view',
										'aria-pressed': templateSelectionMode === 'list',
										title: 'List view',
										onClick: () => setTemplateSelectionMode( 'list' ),
									},
									this.createElement( 'span', { className: 'dashicons dashicons-list-view', 'aria-hidden': true } )
								),
								this.createElement(
									'button',
									{
										type: 'button',
										className: templateSelectionMode === 'thumbs'
											? 'ds-custom-blocks-kit-edit-modal__template-mode-button ds-custom-blocks-kit-edit-modal__template-mode-button--active'
											: 'ds-custom-blocks-kit-edit-modal__template-mode-button',
										'aria-label': 'Thumbnail view',
										'aria-pressed': templateSelectionMode === 'thumbs',
										title: 'Thumbnail view',
										onClick: () => setTemplateSelectionMode( 'thumbs' ),
									},
									this.createElement( 'span', { className: 'dashicons dashicons-grid-view', 'aria-hidden': true } )
								)
							),
							templateSelectionMode === 'list'
								? this.createElement(
									'label',
									{ className: 'ds-custom-blocks-kit-edit-modal__field' },
									this.createElement( 'span', null, 'Page Block Template' ),
									this.createElement(
										'select',
										{
											value: templateId,
											disabled: isLibraryLoading,
											onChange: ( event: Event ) => {
												const nextId = ( event.target as HTMLSelectElement ).value;
												const nextTemplate = templates.find( ( item ) => item.id === nextId ) ?? defaultTemplate;
												selectTemplate( nextTemplate );
											},
										},
										...templates.map( ( item ) => this.createElement(
											'option',
											{ key: item.id, value: item.id },
											item.categoryName ? `${ item.categoryName } — ${ item.label }` : item.label
										) ),
										templateId !== 'default' && ! templates.some( ( item ) => item.id === templateId )
											&& this.createElement( 'option', { value: templateId }, `Saved template (${ templateSlug || templateId })` )
									)
								)
								: this.createElement(
									'div',
									{ className: 'ds-custom-blocks-kit-edit-modal__field ds-custom-blocks-kit-edit-modal__template-thumb-field' },
									this.createElement( 'span', null, 'Page Block Template' ),
									this.createElement(
										'button',
										{
											type: 'button',
											className: 'ds-custom-blocks-kit-edit-modal__template-card',
											'aria-label': `Choose page block template. Current template: ${ selectedTemplateLabel }`,
											'aria-haspopup': 'dialog',
											disabled: isLibraryLoading,
											onClick: () => setTemplatePickerOpen( true ),
										},
										selectedTemplate?.payload.templateImage?.url
											? this.createElement( 'img', { src: selectedTemplate.payload.templateImage.url, alt: '', loading: 'lazy' } )
											: this.createElement( 'span', { className: 'ds-custom-blocks-kit-edit-modal__template-placeholder', 'aria-hidden': true } ),
										this.createElement( 'span', { className: 'ds-custom-blocks-kit-edit-modal__template-card-label' }, selectedTemplateLabel )
									)
								),
							this.libraryService.canManage && this.createElement(
								'button',
								{
									type: 'button',
									className: 'button button-secondary',
									disabled: isLibraryLoading,
									onClick: () => setTemplateManagerOpen( true ),
								},
								'Manage Templates'
							)
						),
					sourcePayload.templateImage && this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-edit-modal__template-image-preview' },
						this.createElement( 'img', {
							src: sourcePayload.templateImage.url,
							alt: sourcePayload.templateImage.fileName,
						} ),
						this.createElement( 'span', null, sourcePayload.templateImage.fileName )
					),
					editingTemplate && this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-edit-modal__template-image-actions' },
						this.createElement( 'input', {
							type: 'file',
							accept: 'image/jpeg,image/png,image/gif,image/webp',
							disabled: isTemplateImageUploading || isTemplateSaving,
							'aria-label': 'Upload template image',
							onChange: uploadManagedTemplateImage,
						} ),
						sourcePayload.templateImage && this.createElement(
							'button',
							{
								type: 'button',
								className: 'button button-secondary',
								disabled: isTemplateImageUploading || isTemplateSaving,
								onClick: () => setSourcePayload( ( previous ) => ( { ...previous, templateImage: null } ) ),
							},
							'Remove image'
						)
					),
					isLibraryLoading && this.createElement(
						'p',
						{ className: 'ds-custom-blocks-kit-edit-modal__library-status' },
						'Loading templates…'
					),
					libraryMessage && this.createElement(
						'p',
						{ className: 'ds-custom-blocks-kit-edit-modal__library-status', role: 'status' },
						libraryMessage
					)
				),
				this.createElement(
					'form',
					{
						className: 'ds-custom-blocks-kit-edit-modal__form',
						onSubmit: ( event: Event ) => event.preventDefault(),
					},
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-edit-modal__tabs', role: 'tablist', 'aria-label': 'Block options' },
						...tabs.map( ( tab ) => this.createElement(
							'button',
							{
								key: tab.id,
								type: 'button',
								role: 'tab',
								id: `ds-custom-blocks-kit-tab-${ tab.id }`,
								'aria-selected': activeTab === tab.id,
								'aria-controls': `ds-custom-blocks-kit-panel-${ tab.id }`,
								disabled: ! tab.enabled,
								className: activeTab === tab.id
									? 'ds-custom-blocks-kit-edit-modal__tab ds-custom-blocks-kit-edit-modal__tab--active'
									: 'ds-custom-blocks-kit-edit-modal__tab',
								onClick: () => setActiveTab( tab.id ),
							},
							tab.label
						) )
					),
					this.createElement(
						'div',
						{
							className: 'ds-custom-blocks-kit-edit-modal__panel',
							role: 'tabpanel',
							id: `ds-custom-blocks-kit-panel-${ activeTab }`,
							'aria-labelledby': `ds-custom-blocks-kit-tab-${ activeTab }`,
						},
						this.renderTab( activeTab, form, updateForm )
					),
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-edit-modal__footer' },
						this.createElement(
							'button',
							{
								type: 'button',
								className: 'ds-custom-blocks-kit-edit-modal__save',
								disabled: editingTemplate
									? isTemplateSaving || isTemplateImageUploading || ! editingTemplate.name.trim() || ! editingTemplate.slug.trim() || ! editingTemplate.categoryId
									: false,
								onClick: editingTemplate ? saveManagedTemplate : savePageBlock,
							},
							editingTemplate ? ( isTemplateSaving ? 'Saving…' : 'Save Template' ) : 'Save'
						),
						this.createElement(
							'div',
							{ className: 'ds-custom-blocks-kit-edit-modal__footer-actions' },
							editingTemplate
								? this.createElement(
									'button',
									{
										type: 'button',
										className: 'button button-secondary',
										disabled: isTemplateSaving || isTemplateImageUploading,
										onClick: cancelTemplateEdit,
									},
									'Return to Template Manager'
								)
								: this.libraryService.canManage && this.createElement(
									'button',
									{
										type: 'button',
										className: 'button button-secondary',
										disabled: isLibraryLoading || library.categories.length === 0,
										onClick: () => setTemplateModalOpen( true ),
									},
									'Save as Template'
								),
							this.createElement(
								'button',
								{ type: 'button', className: 'button button-primary', onClick: onClose },
								'Close'
							)
						)
					)
				),
				isTemplateModalOpen && this.templateModalController.render( {
					categories: library.categories,
					initialImage: sourcePayload.templateImage ?? null,
					onSave: saveTemplate,
					onUploadImage: ( file ) => this.libraryService.uploadTemplateImage( file ),
					onCreateCategory: async ( name ) => {
						const category = await this.libraryService.createCategory( name );
						refreshLibrary();
						return category;
					},
					onRenameCategory: async ( categoryId, name ) => {
						const category = await this.libraryService.renameCategory( categoryId, name );
						refreshLibrary();
						return category;
					},
					onDeleteCategory: async ( categoryId ) => {
						await this.libraryService.deleteCategory( categoryId );
						refreshLibrary();
					},
					onClose: () => setTemplateModalOpen( false ),
				} ),
				isTemplateManagerOpen && this.templateManagerController.render( {
					templates: library.templates,
					onEdit: beginTemplateEdit,
					onDelete: deleteManagedTemplate,
					onClose: () => setTemplateManagerOpen( false ),
				} ),
				isTemplatePickerOpen && this.createElement(
					editorWp.components.Modal,
					{
						contentLabel: 'Choose a page block template',
						headerActions: this.createElement( 'h2', { className: 'ds-custom-blocks-kit-template-picker__title' }, 'Choose Page Block Template' ),
						className: 'ds-custom-blocks-kit-template-picker-modal',
						onRequestClose: () => setTemplatePickerOpen( false ),
						shouldCloseOnClickOutside: true,
					},
					this.createElement(
						'div',
						{ className: 'ds-custom-blocks-kit-template-picker__content' },
						...templateGroups.map( ( group ) => this.createElement(
							'section',
							{ key: group.name, className: 'ds-custom-blocks-kit-template-picker__group' },
							this.createElement( 'h3', { className: 'ds-custom-blocks-kit-template-picker__group-title' }, group.name ),
							this.createElement(
								'div',
								{ className: 'ds-custom-blocks-kit-template-picker__grid' },
								...group.templates.map( ( item ) => this.createElement(
									'button',
									{
										key: item.id,
										type: 'button',
										className: item.id === templateId
											? 'ds-custom-blocks-kit-template-picker__item ds-custom-blocks-kit-template-picker__item--selected'
											: 'ds-custom-blocks-kit-template-picker__item',
										'aria-pressed': item.id === templateId,
										'aria-label': `Select ${ item.label } template`,
										onClick: () => {
											selectTemplate( item );
											setTemplatePickerOpen( false );
										},
									},
									this.createElement(
										'span',
										{ className: 'ds-custom-blocks-kit-template-picker__thumbnail' },
										item.payload.templateImage?.url
											? this.createElement( 'img', { src: item.payload.templateImage.url, alt: '', loading: 'lazy' } )
											: this.createElement( 'span', { className: 'ds-custom-blocks-kit-template-picker__placeholder', 'aria-hidden': true } )
									),
									this.createElement( 'span', { className: 'ds-custom-blocks-kit-template-picker__label' }, item.label )
								) )
							)
						) )
					)
				)
			)
		);
	};

	private renderTab(
		tab: PageBlockFormTabId,
		form: PageBlockFormModel,
		updateForm: <K extends PageBlockFormTabId>( tab: K, value: PageBlockFormModel[ K ] ) => void
	): WPElement
	{
		switch ( tab ) {
			case 'content':
				return this.contentController.render( {
					value: form.content,
					onChange: ( value ) => updateForm( 'content', value ),
					customFields: form.customFields.fields,
					customValues: form.customFields.values,
					onCustomValueChange: ( id, value ) => updateForm( 'customFields', {
						...form.customFields,
						values: { ...form.customFields.values, [ id ]: value },
					} ),
				} );
			case 'repeaters':
				return this.repeatersController.render( {
					value: form.repeaters,
					onChange: ( value ) => updateForm( 'repeaters', value ),
				} );
			case 'customFields':
				return this.customFieldsController.render( {
					value: form.customFields,
					onChange: ( value ) => updateForm( 'customFields', value ),
				} );
			case 'buttons':
				return this.buttonsController.render( {
					value: form.buttons,
					onChange: ( value ) => updateForm( 'buttons', value ),
				} );
			case 'media':
				return this.mediaController.render( {
					value: form.media,
					onChange: ( value ) => updateForm( 'media', value ),
				} );
			case 'customisations':
				return this.customisationsController.render( {
					value: form.customisations,
					onChange: ( value ) => updateForm( 'customisations', value ),
				} );
			case 'settings':
				return this.settingsController.render( {
					value: form.settings,
					onChange: () => undefined,
				} );
		}
	}

	private errorMessage( error: unknown ): string
	{
		return error instanceof Error ? error.message : 'The template library could not be loaded.';
	}
}
