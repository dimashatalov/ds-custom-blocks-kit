import type { PageBlockTemplatePayloadModel, TemplateImageModel } from '../../gutenberg-blocks/models/page-block-form-model';
import type { SettingsCategoryModel, SettingsTemplateModel, SimpleTablesConstructor, SimpleTablesInstanceModel, SimpleTablesOptionsModel } from '../models/settings-model';
import { SettingsApiService } from '../services/settings-api-service';

type NoticeCallback = ( message: string, isError?: boolean ) => void;

export class TemplateSettingsController
{
	private readonly config = window.dsCustomBlocksKitSettingsConfig;
	private readonly table: SimpleTablesInstanceModel | null;
	private categories: SettingsCategoryModel[] = [];
	private currentPayload: PageBlockTemplatePayloadModel | null = null;
	private searchTimer = 0;
	private categoriesReady: Promise<void> = Promise.resolve();

	constructor(
		private readonly root: HTMLElement,
		private readonly api: SettingsApiService,
		private readonly showNotice: NoticeCallback
	) {
		this.table = this.createTable( {
			target: this.element( '[data-template-table]' ),
			ajax_url: this.config.ajaxUrl,
			ajax_vars: {
				action: this.config.actions.templateRows,
				nonce: this.config.nonce,
				page: 1,
				per_page: 25,
				search_string: '',
				status: '',
				category_id: 0,
				sort_by: 'name',
				sort_dir: 'asc',
			},
			items_per_page: 25,
			cols: [
				{ title: this.config.labels.templateName, display: 'name' },
				{ title: this.config.labels.templateSlug, display: 'slug' },
				{ title: this.config.labels.categoryName, display: 'category' },
				{ title: this.config.labels.status, display: 'status' },
				{ title: this.config.labels.updated, display: 'updated_at' },
				{ title: this.config.labels.actions, display: 'actions' },
			],
			empty_message: this.config.labels.templateEmpty,
		} );
	}

	register(): void
	{
		this.registerTableControls();
		this.registerTemplateDialog();
		this.table?.update();
		this.categoriesReady = this.refreshCategories().catch( ( error: unknown ) => this.showNotice( this.errorMessage( error ), true ) );
	}

	refreshCategories(): Promise<void>
	{
		this.categoriesReady = this.api.request<SettingsCategoryModel[]>( this.config.actions.categories ).then( ( categories ) => {
			this.categories = categories;
			this.renderCategoryOptions();
		} );

		return this.categoriesReady;
	}

	private registerTableControls(): void
	{
		this.element<HTMLInputElement>( '[data-template-search]' ).addEventListener( 'input', ( event ) => {
			window.clearTimeout( this.searchTimer );
			this.searchTimer = window.setTimeout( () => {
				this.updateTableVariables( { search_string: ( event.currentTarget as HTMLInputElement ).value, page: 1 } );
			}, 250 );
		} );

		this.element<HTMLSelectElement>( '[data-template-category-filter]' ).addEventListener( 'change', ( event ) => {
			this.updateTableVariables( { category_id: Number( ( event.currentTarget as HTMLSelectElement ).value ), page: 1 } );
		} );

		this.element<HTMLSelectElement>( '[data-template-status-filter]' ).addEventListener( 'change', ( event ) => {
			this.updateTableVariables( { status: ( event.currentTarget as HTMLSelectElement ).value, page: 1 } );
		} );

		this.element<HTMLSelectElement>( '[data-template-sort]' ).addEventListener( 'change', ( event ) => {
			const [ sort_by, sort_dir ] = ( event.currentTarget as HTMLSelectElement ).value.split( ':' );
			this.updateTableVariables( { sort_by, sort_dir, page: 1 } );
		} );

		this.element( '[data-template-table]' ).addEventListener( 'click', ( event ) => {
			const button = ( event.target as Element ).closest<HTMLButtonElement>( '[data-template-action]' );
			const id = Number( button?.dataset.id );

			if ( ! button || ! id ) {
				return;
			}

			if ( button.dataset.templateAction === 'edit' ) {
				this.openTemplate( id ).catch( ( error: unknown ) => this.showNotice( this.errorMessage( error ), true ) );
			}

			if ( button.dataset.templateAction === 'status' ) {
				this.changeStatus( id, button.dataset.status ?? '' );
			}

			if ( button.dataset.templateAction === 'delete' ) {
				this.deleteTemplate( id );
			}
		} );
	}

	private registerTemplateDialog(): void
	{
		const dialog = this.element<HTMLDialogElement>( '[data-template-dialog]' );
		const form = this.element<HTMLFormElement>( '[data-template-form]' );

		this.root.querySelectorAll<HTMLButtonElement>( '[data-template-close], [data-template-cancel]' ).forEach( ( button ) => {
			button.addEventListener( 'click', () => dialog.close() );
		} );

		this.element<HTMLInputElement>( '[data-template-image]' ).addEventListener( 'change', ( event ) => {
			this.uploadTemplateImage( ( event.currentTarget as HTMLInputElement ) );
		} );

		this.element<HTMLButtonElement>( '[data-template-image-remove]' ).addEventListener( 'click', () => {
			if ( this.currentPayload ) {
				this.currentPayload.templateImage = null;
			}

			this.renderImage( null );
		} );

		form.addEventListener( 'submit', ( event ) => {
			event.preventDefault();
			this.saveTemplate();
		} );
	}

	private async openTemplate( templateId: number ): Promise<void>
	{
		await this.categoriesReady;
		const template = await this.api.request<SettingsTemplateModel>( this.config.actions.getTemplate, { templateId } );
		const dialog = this.element<HTMLDialogElement>( '[data-template-dialog]' );

		this.currentPayload = JSON.parse( JSON.stringify( template.payload ) ) as PageBlockTemplatePayloadModel;
		this.element<HTMLInputElement>( '[data-template-id]' ).value = template.id;
		this.element<HTMLInputElement>( '[data-template-name]' ).value = template.name;
		this.element<HTMLInputElement>( '[data-template-slug]' ).value = template.slug;
		this.element<HTMLSelectElement>( '[data-template-category]' ).value = String( template.categoryId );
		this.element<HTMLSelectElement>( '[data-template-status]' ).value = template.status;
		this.element<HTMLParagraphElement>( '[data-template-message]' ).hidden = true;
		this.renderImage( this.currentPayload.templateImage ?? null );
		this.element<HTMLInputElement>( '[data-template-image]' ).value = '';
		dialog.showModal();
	}

	private async uploadTemplateImage( input: HTMLInputElement ): Promise<void>
	{
		const file = input.files?.[ 0 ];

		if ( ! file ) {
			return;
		}

		this.setDialogMessage( '' );
		this.setSaveBusy( true );

		try {
			const image = await this.api.uploadImage( file );

			if ( this.currentPayload ) {
				this.currentPayload.templateImage = image;
			}

			this.renderImage( image );
		} catch ( error ) {
			this.setDialogMessage( this.errorMessage( error ) );
		} finally {
			input.value = '';
			this.setSaveBusy( false );
		}
	}

	private async saveTemplate(): Promise<void>
	{
		if ( ! this.currentPayload ) {
			return;
		}

		this.setDialogMessage( '' );
		this.setSaveBusy( true );

		try {
			await this.api.request<SettingsTemplateModel>( this.config.actions.updateTemplate, {
				templateId: this.element<HTMLInputElement>( '[data-template-id]' ).value,
				name: this.element<HTMLInputElement>( '[data-template-name]' ).value.trim(),
				slug: this.element<HTMLInputElement>( '[data-template-slug]' ).value.trim(),
				categoryId: this.element<HTMLSelectElement>( '[data-template-category]' ).value,
				status: this.element<HTMLSelectElement>( '[data-template-status]' ).value,
				payload: JSON.stringify( this.currentPayload ),
			} );

			this.element<HTMLDialogElement>( '[data-template-dialog]' ).close();
			this.showNotice( this.config.labels.templateSaved );
			this.refreshTable();
		} catch ( error ) {
			this.setDialogMessage( this.errorMessage( error ) );
		} finally {
			this.setSaveBusy( false );
		}
	}

	private async changeStatus( templateId: number, status: string ): Promise<void>
	{
		try {
			await this.api.request( this.config.actions.setStatus, { templateId, status } );
			this.showNotice( this.config.labels.templateStatusChanged );
			this.refreshTable();
		} catch ( error ) {
			this.showNotice( this.errorMessage( error ), true );
		}
	}

	private async deleteTemplate( templateId: number ): Promise<void>
	{
		if ( ! window.confirm( this.config.labels.confirmDeleteTemplate ) ) {
			return;
		}

		try {
			await this.api.request( this.config.actions.deleteTemplate, { templateId } );
			this.showNotice( this.config.labels.templateDeleted );
			this.refreshTable();
		} catch ( error ) {
			this.showNotice( this.errorMessage( error ), true );
		}
	}

	private renderCategoryOptions(): void
	{
		const filter = this.element<HTMLSelectElement>( '[data-template-category-filter]' );
		const selectedFilter = filter.value;
		filter.replaceChildren( this.option( '0', this.config.labels.allCategories ), ...this.categories.map( ( category ) => this.option( String( category.id ), category.name ) ) );
		filter.value = this.categories.some( ( category ) => String( category.id ) === selectedFilter ) ? selectedFilter : '0';

		const editor = this.element<HTMLSelectElement>( '[data-template-category]' );
		const selectedCategory = editor.value;
		editor.replaceChildren( ...this.categories.map( ( category ) => this.option( String( category.id ), category.name ) ) );

		if ( this.categories.some( ( category ) => String( category.id ) === selectedCategory ) ) {
			editor.value = selectedCategory;
		}
	}

	private renderImage( image: TemplateImageModel | null ): void
	{
		const preview = this.element<HTMLElement>( '[data-template-image-preview]' );
		const removeButton = this.element<HTMLButtonElement>( '[data-template-image-remove]' );
		const imageElement = this.element<HTMLImageElement>( '[data-template-image-preview-img]' );

		preview.hidden = ! image;
		removeButton.hidden = ! image;

		if ( image ) {
			imageElement.src = image.url;
			this.element<HTMLElement>( '[data-template-image-name]' ).textContent = image.fileName;
		} else {
			imageElement.removeAttribute( 'src' );
			this.element<HTMLElement>( '[data-template-image-name]' ).textContent = '';
		}
	}

	private setDialogMessage( message: string ): void
	{
		const element = this.element<HTMLParagraphElement>( '[data-template-message]' );
		element.textContent = message;
		element.hidden = message === '';
	}

	private setSaveBusy( busy: boolean ): void
	{
		this.element<HTMLButtonElement>( '[data-template-save]' ).disabled = busy;
	}

	private updateTableVariables( values: Record<string, string | number> ): void
	{
		if ( ! this.table ) {
			return;
		}

		this.table.set_ajax_vars( { ...this.table.getAjaxVars(), ...values } );
		this.table.update();
	}

	private refreshTable(): void
	{
		this.updateTableVariables( { page: 1 } );
	}

	private option( value: string, label: string ): HTMLOptionElement
	{
		const option = document.createElement( 'option' );
		option.value = value;
		option.textContent = label;

		return option;
	}

	private createTable( options: SimpleTablesOptionsModel ): SimpleTablesInstanceModel | null
	{
		const library = window.SimpleTables;
		const Constructor = ( typeof library === 'function' ? library : library?.default ) as SimpleTablesConstructor | undefined;

		return Constructor ? new Constructor( options ) : null;
	}

	private element<T extends HTMLElement = HTMLElement>( selector: string ): T
	{
		const element = this.root.querySelector<T>( selector );

		if ( ! element ) {
			throw new Error( `Missing settings element: ${ selector }` );
		}

		return element;
	}

	private errorMessage( error: unknown ): string
	{
		return error instanceof Error ? error.message : this.config.labels.error;
	}
}
